import bcrypt from 'bcrypt';

async function hashPassword() {
  const password = '9*765$#@123';
  const hash = await bcrypt.hash(password, 10);
  console.log('Bcrypt Hash for ' + password + ':');
  console.log(hash);
}

hashPassword();
