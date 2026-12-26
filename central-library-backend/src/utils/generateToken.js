
import jwt from 'jsonwebtoken';

const generateToken = (librarian) => {
  const secret = process.env.JWT_SECRET;

  if (!secret || typeof secret !== 'string') {
    throw new Error('JWT_SECRET is missing or invalid');
  }

  return jwt.sign(
    {
      role: 'LIBRARIAN'
    },
    secret,
    {
      algorithm: 'HS256',
      subject: String(librarian.id),
      expiresIn: '1d'
    }
  );
};

export default generateToken;
