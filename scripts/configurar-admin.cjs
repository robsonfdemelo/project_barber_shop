const fs = require("node:fs")
const crypto = require("node:crypto")
const path = require("node:path").join(__dirname, "..", ".env")
const env = fs.readFileSync(path, "utf8")
if (/^\s*FILIPS_ADMIN_HASH\s*=/m.test(env)) {
  console.log(
    "A senha já foi configurada. Para trocar, remova apenas a linha FILIPS_ADMIN_HASH do .env e execute novamente.",
  )
} else {
  const password = crypto.randomBytes(18).toString("base64url")
  const hash = crypto.createHash("sha256").update(password).digest("hex")
  fs.appendFileSync(path, "\nFILIPS_ADMIN_HASH=" + hash + "\n")
  console.log(
    "Senha do painel da Filip’s (guarde agora e não compartilhe prints):",
    password,
  )
}
