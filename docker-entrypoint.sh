#!/bin/sh
set -e
node -r dotenv/config node_modules/typeorm/cli.js migration:run -d dist/config/typeorm.config.js
if [ "$SEED_ON_STARTUP" != "false" ]; then
  node -r dotenv/config dist/seed/seed.js
fi
exec node dist/main.js
