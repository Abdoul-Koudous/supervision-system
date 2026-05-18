const bcrypt = require("bcryptjs");

async function hash() {
  const hashed = await bcrypt.hash("ton_nouveau_mot_de_passe", 10);
  console.log(hashed);
}

hash();