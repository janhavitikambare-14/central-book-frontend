
import jwt from 'jsonwebtoken';

const authenticateLibrarian = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Authentication token is required'
      });
    }

    const token = authHeader.slice(7).trim();

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET,
      { algorithms: ['HS256'] }
    );

    if (decoded.role !== 'LIBRARIAN' || !decoded.sub) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    const librarianId = Number(decoded.sub);

    if (!Number.isSafeInteger(librarianId) || librarianId <= 0) {
      return res.status(401).json({
        success: false,
        message: 'Invalid librarian identity'
      });
    }

    req.user = {
      id: librarianId,
      role: decoded.role
    };

    next();

  } catch (error) {
    console.error(
      'JWT verification failed:',
      error.name,
      error.message
    );

    return res.status(401).json({
      success: false,
      message: 'Invalid or expired authentication token'
    });
  }
};

export default authenticateLibrarian;
