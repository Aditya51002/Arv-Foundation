const env = require("./config/env");
const mongoose = require("mongoose");
const dns = require("dns");
const app = require("./app");
const { seedContentIfEmpty } = require("./seed/defaultContent");
const { checkProdEnv } = require("./scripts/check-prod-env");

if (process.env.NODE_ENV === "production") {
  const check = checkProdEnv(process.env);
  if (!check.ok) {
    console.error("FATAL: Production environment validation failed:");
    for (const err of check.errors) {
      console.error(` - ${err}`);
    }
    process.exit(1);
  }
}

// Some networks block SRV lookups used by mongodb+srv. Allow explicit DNS servers.
if (env.mongodbDnsServers.length > 0) {
  dns.setServers(env.mongodbDnsServers);
  console.log("Using custom DNS servers for MongoDB:", env.mongodbDnsServers.join(", "));
}

async function connectToMongo() {
  const baseOptions = {
    family: 4,
    serverSelectionTimeoutMS: 10000,
  };

  try {
    await mongoose.connect(env.mongodbUri, baseOptions);
    console.log("MongoDB Connected");
  } catch (err) {
    const isSrvLookupError =
      typeof err.message === "string" && err.message.includes("querySrv");

    if (isSrvLookupError && env.mongodbUriFallback) {
      console.warn(
        "Primary MongoDB URI failed with SRV lookup error. Retrying with MONGODB_URI_FALLBACK..."
      );

      try {
        await mongoose.connect(env.mongodbUriFallback, baseOptions);
        console.log("MongoDB Connected via fallback URI");
        return;
      } catch (fallbackErr) {
        console.error("MongoDB Fallback Connection Error:", fallbackErr.message);
      }
    }

    console.error("MongoDB Connection Error:", err.message);
    process.exit(1);
  }
}

connectToMongo().then(async () => {
  await seedContentIfEmpty();
  app.listen(env.port, () => console.log(`Server running on port ${env.port}`));
});
