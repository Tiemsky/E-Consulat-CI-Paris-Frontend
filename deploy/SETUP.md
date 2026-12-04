# Déploiement du frontend e-Consulat Paris (staging + production)

Standard `ec2-cicd`, mode SSM : OIDC, ECR, paramètres chiffrés, blue/green. `develop` déploie le staging ; la
production se lance à la main (`workflow_dispatch`). Application `econsulat-paris-frontend`.

Ce dépôt est **public** : n'y écrire ni identifiant de compte AWS, ni identifiant d'instance, ni adresse IP, ni clé.
Ces valeurs sont dans le guide du dépôt de l'API (privé) et marquées ci-dessous par `<...>`.

| Environnement | Domaine du frontend | Domaine de l'API |
|---|---|---|
| staging | `staging.econsulat-paris.scbsystems.org` | `api.staging.econsulat-paris.scbsystems.org` |
| production | `econsulat-paris.scbsystems.org` | `api.econsulat-paris.scbsystems.org` |

Le frontend tourne sur le **même serveur** que l'API de son environnement.

## Décision : même origine
Le navigateur appelle `/api/v1` sur le domaine du frontend ; le serveur web relaie `/api/` vers le domaine de l'API.
Conséquences : une seule image pour tous les environnements (`NEXT_PUBLIC_API_URL=/api/v1`), pas de CORS, cookie de
session propre à un seul domaine. Le domaine `api.` reste utilisé par le webhook Stripe et par le serveur Next.js
(`API_INTERNAL_URL`). La clé publique Stripe (`NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`) est fixée à la construction : elle
est vide dans l'image, donc **le paiement par carte reste désactivé** tant qu'elle n'est pas fournie à l'exécution
(suite à faire, hors de ce guide).

## 0. Choisir les ports (lecture seule, CloudShell)
Ne jamais deviner sur un serveur partagé. Lister les ports déjà pris, puis noter deux ports libres consécutifs par
environnement (`<PORT_BLEU>`, `<PORT_VERT>`) :

    sudo ss -ltnH | awk '{print $4}' | sed 's/.*://' | sort -n | tr '\n' ' '; echo

(à lancer sur chaque serveur avec `aws ssm send-command`, comme pour les autres blocs de ce guide.)

## 1. AWS : livraison (CloudShell, fichiers de `deploy/aws/`)
    export AWS_REGION=us-east-1 AWS_PAGER=""; SUB='Tiemsky@42318635/E-Consulat-CI-Paris-Frontend@1483161371'
    aws cloudformation deploy --stack-name econsulat-paris-frontend-cicd-shared --template-file app-shared.cfn.yml \
      --capabilities CAPABILITY_NAMED_IAM --parameter-overrides AppName=econsulat-paris-frontend GitHubRepo=$SUB
    for env in staging:<ROLE_STAGING>:<ID_INSTANCE_STAGING> production:<ROLE_PRODUCTION>:<ID_INSTANCE_PRODUCTION>; do
      IFS=: read -r E ROLE ID <<<"$env"
      aws cloudformation deploy --stack-name econsulat-paris-frontend-cicd-$E --template-file app-env.cfn.yml \
        --capabilities CAPABILITY_NAMED_IAM --parameter-overrides AppName=econsulat-paris-frontend Environment=$E \
        GitHubRepo=$SUB InstanceRoleName=$ROLE
      aws ec2 create-tags --resources $ID --tags Key=Deploy-econsulat-paris-frontend-$E,Value=true
    done

Le sujet OIDC de ce dépôt est immuable (`repo:Tiemsky@42318635/E-Consulat-CI-Paris-Frontend@1483161371`) : il se passe
dans `GitHubRepo` sans le préfixe `repo:`.

## 2. Paramètres chiffrés (`/econsulat-paris-frontend/<env>/<CLÉ>`, type SecureString)
| Clé | staging | production |
|---|---|---|
| `API_INTERNAL_URL` | `https://api.staging.econsulat-paris.scbsystems.org/api/v1` | `https://api.econsulat-paris.scbsystems.org/api/v1` |

    aws ssm put-parameter --type SecureString --name /econsulat-paris-frontend/staging/API_INTERNAL_URL \
      --value 'https://api.staging.econsulat-paris.scbsystems.org/api/v1' --query Version

## 3. À changer côté API (paramètres `/econsulat-paris-api/<env>/`, puis redéployer l'API)
Avec la même origine, l'usager se connecte sur le domaine du frontend :

| Clé de l'API | staging | production |
|---|---|---|
| `APP_URL`, `FRONTEND_URL` | `https://staging.econsulat-paris.scbsystems.org` | `https://econsulat-paris.scbsystems.org` |
| `AUTH_WEB_ORIGINS` | `https://staging.econsulat-paris.scbsystems.org` | `https://econsulat-paris.scbsystems.org` |

`SESSION_DOMAIN` reste vide : le cookie est propre au domaine du frontend. Le webhook Stripe garde le domaine `api.`.

## 4. GitHub (par une personne autorisée)
Variables du dépôt : `APP_NAME=econsulat-paris-frontend`, `AWS_REGION=us-east-1`, `ECR_REPOSITORY` (**l'URI complète**, sortie `RepositoryUri` de la pile partagée, par exemple
`123456789012.dkr.ecr.us-east-1.amazonaws.com/econsulat-paris-frontend`, pas le nom seul), `AWS_BUILD_ROLE_ARN`.
Environnements `staging` et `production` : `AWS_DEPLOY_ROLE_ARN` (sorties des piles de l'étape 1). Sur `production`,
activer les relecteurs requis (le dépôt étant public, ils sont disponibles). Poser les variables **avant** la première
fusion : un déploiement lancé trop tôt échoue.

## 5. Serveur (session SSM, depuis une copie de `deploy/`)
    sudo deploy/bootstrap.sh --app econsulat-paris-frontend --env <env> --mode ssm --registry ecr \
      --image-repo <URI_ECR_COMPLETE> --region us-east-1 --proxy apache --framework generic \
      --blue-port <PORT_BLEU> --green-port <PORT_VERT> --env-file-gid 65533

`--image-repo` prend l'URI complète (registre et dépôt). `--env-file-gid 65533` : l'utilisateur `nextjs` de l'image a pour
groupe `nogroup` (65533), pas `www-data` ; sans cette valeur, le déploiement échoue sur `cannot resolve the group` puis
sur `/app/.env is not readable`. Le `.env` du frontend ne contient que `API_INTERNAL_URL`. Vérifier la valeur avec
`docker run --rm --entrypoint id <image> -g nextjs`.

## 6. DNS, serveur web, certificat
Faire pointer le domaine du frontend vers le serveur de l'environnement. Modules Apache nécessaires :
`sudo a2enmod proxy proxy_http ssl headers`. Puis, sur ce serveur :

    <VirtualHost *:80>
      ServerName <domaine du frontend>
      ProxyPreserveHost On
      RequestHeader set X-Forwarded-Proto "https"
      SSLProxyEngine On
      <Location "/api/">
        ProxyPreserveHost Off
      </Location>
      ProxyPass        /api/ https://<domaine de l'API>/api/
      ProxyPassReverse /api/ https://<domaine de l'API>/api/
      Include /etc/econsulat-paris-frontend/<env>-upstream.conf
    </VirtualHost>

    sudo a2ensite econsulat-paris-frontend && sudo apache2ctl configtest && sudo systemctl reload apache2
    sudo certbot certonly --webroot -w /var/www/acme -d <domaine du frontend>

Sur un serveur partagé, Apache sert déjà d'autres sites : publier d'abord le bloc `*:80` seul (avec
`Alias /.well-known/acme-challenge/ /var/www/acme/.well-known/acme-challenge/` et la redirection HTTPS), recharger,
obtenir le certificat par `--webroot`, puis ajouter le bloc `*:443` ci-dessus avec `SSLCertificateFile` et
`SSLCertificateKeyFile` vers `/etc/letsencrypt/live/<domaine>/`. Cela évite que `certbot --apache` réécrive la
configuration des autres sites, et un certificat absent empêcherait le rechargement d'Apache.

Les lignes `ProxyPass /api/` doivent rester **avant** le `Include` (qui relaie `/` vers le frontend).
Le relais passe par le domaine de l'API, donc il suit tout seul les bascules blue/green de l'API.

## 7. Déployer, vérifier, revenir en arrière
Staging : fusion dans `develop`. Production : `gh workflow run deploy-production.yml --ref main`.

Vérifier après un déploiement (le relais et la même origine) :

    curl -s -o /dev/null -w "%{http_code}\n" https://<domaine du frontend>/healthz
    curl -s -o /dev/null -w "%{http_code}\n" https://<domaine du frontend>/api/v1/services

Les deux doivent répondre `200`. Le déploiement lui-même vérifie `/readyz` (le serveur du frontend joint l'API), puis `/` et `/login`, avant la bascule. Retour arrière : workflow `Rollback`, ou sur le serveur
`sudo econsulat-paris-frontend-release --env <env> --action rollback`. Faire un essai de retour arrière en staging
avant la première production. Le bouton d'un workflow manuel n'apparaît que lorsque le fichier est sur la branche par
défaut du dépôt.
