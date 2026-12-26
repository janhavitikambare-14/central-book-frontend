
import { Router } from 'express';
import prisma from '../db.js';
import authenticateLibrarian from '../middleware/auth.middleware.js';

const router = Router();

// All book-management routes require librarian authentication.
router.use(authenticateLibrarian);

// GET ALL BOOKS + SEARCH
router.get('/', async (req, res) => {
  try {
    const search = String(req.query.search || '').trim();

    const books = await prisma.book.findMany({
      where: search
        ? {
            OR: [
              { title: { contains: search, mode: 'insensitive' } },
              { author: { contains: search, mode: 'insensitive' } },
              { category: { contains: search, mode: 'insensitive' } },
              { isbn: { contains: search, mode: 'insensitive' } }
            ]
          }
        : undefined,
      orderBy: { createdAt: 'desc' }
    });

    return res.status(200).json({
      success: true,
      count: books.length,
      books
    });
  } catch (error) {
    console.error('Get books error:', error);
    return res.status(500).json({
      success: false,
      message: 'Unable to retrieve books'
    });
  }
});

// ADD NEW BOOK
router.post('/', async (req, res) => {
  try {
    const {
      title,
      author,
      category,
      isbn,
      totalCopies,
      availableCopies,
      cover,
      description
    } = req.body;

    if (
      !title?.trim() ||
      !author?.trim() ||
      !category?.trim() ||
      !isbn?.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: 'Title, author, category and ISBN are required'
      });
    }

    if (
      !Number.isInteger(totalCopies) ||
      totalCopies < 1
    ) {
      return res.status(400).json({
        success: false,
        message: 'Total copies must be a positive whole number'
      });
    }

    const available = availableCopies ?? totalCopies;

    if (
      !Number.isInteger(available) ||
      available < 0 ||
      available > totalCopies
    ) {
      return res.status(400).json({
        success: false,
        message: 'Available copies must be between 0 and total copies'
      });
    }

    const book = await prisma.book.create({
      data: {
        title: title.trim(),
        author: author.trim(),
        category: category.trim(),
        isbn: isbn.trim(),
        totalCopies,
        availableCopies: available,
        cover: cover || null,
        description: description || null
      }
    });

    return res.status(201).json({
      success: true,
      message: 'Book added successfully',
      book
    });
  } catch (error) {
    if (error.code === 'P2002') {
      return res.status(409).json({
        success: false,
        message: 'A book with this ISBN already exists'
      });
    }

    console.error('Add book error:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to add book'
    });
  }
});

// UPDATE BOOK
router.put('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid book ID'
      });
    }

    const existingBook = await prisma.book.findUnique({
      where: { id }
    });

    if (!existingBook) {
      return res.status(404).json({
        success: false,
        message: 'Book not found'
      });
    }

    const {
      title,
      author,
      category,
      isbn,
      totalCopies,
      availableCopies,
      cover,
      description
    } = req.body;

    const data = {};

    for (const field of ['title', 'author', 'category', 'isbn']) {
      if (req.body[field] !== undefined) {
        if (
          typeof req.body[field] !== 'string' ||
          !req.body[field].trim()
        ) {
          return res.status(400).json({
            success: false,
            message: `${field} cannot be empty`
          });
        }

        data[field] = req.body[field].trim();
      }
    }

    if (totalCopies !== undefined) {
      if (!Number.isInteger(totalCopies) || totalCopies < 1) {
        return res.status(400).json({
          success: false,
          message: 'Total copies must be a positive whole number'
        });
      }

      data.totalCopies = totalCopies;
    }

    if (availableCopies !== undefined) {
      if (!Number.isInteger(availableCopies) || availableCopies < 0) {
        return res.status(400).json({
          success: false,
          message: 'Available copies cannot be negative'
        });
      }

      data.availableCopies = availableCopies;
    }

    const finalTotal = data.totalCopies ?? existingBook.totalCopies;
    const finalAvailable =
      data.availableCopies ?? existingBook.availableCopies;

    if (finalAvailable > finalTotal) {
      return res.status(400).json({
        success: false,
        message: 'Available copies cannot exceed total copies'
      });
    }

    if (cover !== undefined) {
      data.cover = cover || null;
    }

    if (description !== undefined) {
      data.description = description || null;
    }

    const book = await prisma.book.update({
      where: { id },
      data
    });

    return res.status(200).json({
      success: true,
      message: 'Book updated successfully',
      book
    });
  } catch (error) {
    if (error.code === 'P2002') {
      return res.status(409).json({
        success: false,
        message: 'This ISBN is already assigned to another book'
      });
    }

    console.error('Update book error:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to update book'
    });
  }
});

// DELETE BOOK
router.delete('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid book ID'
      });
    }

    await prisma.book.delete({
      where: { id }
    });

    return res.status(200).json({
      success: true,
      message: 'Book deleted successfully'
    });
  } catch (error) {
    if (error.code === 'P2025') {
      return res.status(404).json({
        success: false,
        message: 'Book not found'
      });
    }

    if (error.code === 'P2003') {
      return res.status(409).json({
        success: false,
        message: 'This book has associated requests or history and cannot be deleted'
      });
    }

    console.error('Delete book error:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to delete book'
    });
  }
});

export default router;
