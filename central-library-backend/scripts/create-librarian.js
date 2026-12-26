import 'dotenv/config';

import bcrypt from 'bcryptjs';
import prisma from '../src/db.js';

const createLibrarian = async () => {
  try {
    const fullName = process.env.INITIAL_LIBRARIAN_NAME?.trim();
    const email = process.env.INITIAL_LIBRARIAN_EMAIL?.trim().toLowerCase();
    const mobileNumber = process.env.INITIAL_LIBRARIAN_MOBILE?.trim();
    const password = process.env.INITIAL_LIBRARIAN_PASSWORD;

    if (!fullName || !email || !mobileNumber || !password) {
      throw new Error(
        'Please configure all INITIAL_LIBRARIAN variables in .env'
      );
    }

    if (password.length < 10) {
      throw new Error('Librarian password must be at least 10 characters');
    }

    const existing = await prisma.librarian.findFirst({
      where: {
        OR: [
          { email },
          { mobileNumber }
        ]
      }
    });

    if (existing) {
      console.log('A librarian account with this email or mobile already exists.');
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const librarian = await prisma.librarian.create({
      data: {
        fullName,
        email,
        mobileNumber,
        password: hashedPassword
      }
    });

    console.log('================================');
    console.log('LIBRARIAN ACCOUNT CREATED');
    console.log('================================');
    console.log(`Name: ${librarian.fullName}`);
    console.log(`Email: ${librarian.email}`);
    console.log(`Mobile: ${librarian.mobileNumber}`);
    console.log('Password: Stored securely as a hash');
  } catch (error) {
    console.error('Unable to create librarian:', error.message);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
};

createLibrarian();