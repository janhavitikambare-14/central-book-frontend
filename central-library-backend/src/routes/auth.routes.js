import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { rateLimit } from 'express-rate-limit';

import prisma from '../db.js';
import generateToken from '../utils/generateToken.js';
import authenticateLibrarian from '../middleware/auth.middleware.js';

const router = Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many login attempts. Please try again after 15 minutes.'
  }
});

// LIBRARIAN LOGIN
router.post('/librarian/login', loginLimiter, async (req, res) => {
  try {
    const { identifier, password } = req.body;

    if (
      typeof identifier !== 'string' ||
      typeof password !== 'string' ||
      !identifier.trim() ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: 'Email or mobile number and password are required'
      });
    }

    const loginIdentifier = identifier.trim();

    const librarian = await prisma.librarian.findFirst({
      where: {
        OR: [
          { email: loginIdentifier.toLowerCase() },
          { mobileNumber: loginIdentifier }
        ]
      }
    });

    if (!librarian) {
      return res.status(401).json({
        success: false,
        message: 'Invalid login credentials'
      });
    }

    const passwordMatch = await bcrypt.compare(
      password,
      librarian.password
    );

    if (!passwordMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid login credentials'
      });
    }

    const token = generateToken(librarian);

    return res.status(200).json({
      success: true,
      message: 'Librarian login successful',
      token,
      librarian: {
        id: librarian.id,
        fullName: librarian.fullName,
        email: librarian.email,
        mobileNumber: librarian.mobileNumber,
        role: 'LIBRARIAN'
      }
    });

  } catch (error) {
    console.error('Librarian login error:', error);

    return res.status(500).json({
      success: false,
      message: 'Something went wrong during login'
    });
  }
});

// GET LOGGED-IN LIBRARIAN PROFILE
router.get('/librarian/me', authenticateLibrarian, async (req, res) => {
  try {
    const librarian = await prisma.librarian.findUnique({
      where: {
        id: req.user.id
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        mobileNumber: true
      }
    });

    if (!librarian) {
      return res.status(404).json({
        success: false,
        message: 'Librarian account not found'
      });
    }

    return res.status(200).json({
      success: true,
      librarian: {
        ...librarian,
        role: 'LIBRARIAN'
      }
    });

  } catch (error) {
    console.error('Librarian profile error:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to retrieve librarian profile'
    });
  }
});

export default router;