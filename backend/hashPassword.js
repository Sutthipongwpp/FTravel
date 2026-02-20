const bcrypt = require('bcrypt');

const password = '68426842';
bcrypt.hash(password, 10).then(hash => {
  console.log('Hashed Password:');
  console.log(hash);
  console.log('\nCopy hash ข้างบนไปใช้ใน SQL');
});