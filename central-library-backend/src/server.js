
import 'dotenv/config';

import app from './app.js';

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log('================================');
  console.log('     CENTRAL LIBRARY BACKEND');
  console.log('================================');
  console.log(`Server running on port ${PORT}`);
  console.log(`API: http://localhost:${PORT}`);
  console.log(`Health: http://localhost:${PORT}/api/health`);
  console.log(`Database: http://localhost:${PORT}/api/db-check`);
});
