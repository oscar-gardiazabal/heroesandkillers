#
echo "deploy.sh stage=$1 && NUXT_ENV_API_URL=$NUXT_ENV_API_URL?"
# read answer

# # CLEAN
# modclean -r --ignore="@serverless/**"

# INSTALL SERVERLESS PLUGINS
(cd .serverless_plugins && npm i)

# AWS s3 PRE-UPLOAD (prevent broken urls)
aws --profile personal s3 cp .nuxt/dist/client s3://comoquiero-nuxt-$1-assets --recursive --quiet

# DEPLOY FUNCTION
echo "deploy.sh sls deploy function -f nuxt --stage $1"
sls deploy function -f nuxt --stage $1

# AWS s3 SYNC
echo "deploy.sh sls s3sync --stage $1"
sls s3sync --stage $1

# https://docs.aws.amazon.com/cli/latest/reference/cloudfront/create-invalidation.html
# testing.comoquiero.net
aws --profile personal cloudfront create-invalidation --distribution-id $CLOUDFRONT --paths "/*"