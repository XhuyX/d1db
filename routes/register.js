const express = require('express');
const router = express.Router();
const AuthenticationService = require('../services/AuthenticationService');

const authenticationService = new AuthenticationService();

/**
 * GET /register - Show registration form
 */
router.get('/', (req, res) => {
  // Nếu đã đăng nhập, redirect về trang chủ
  if (req.session.loggedUser) {
    return res.redirect('/characters');
  }

  res.render('register', {
    errorMessage: null,
    successMessage: null
  });
});

/**
 * POST /register - Process registration
 */
router.post('/', async (req, res) => {
  try {
    const { username, password, confirmPassword } = req.body;

    // Validate input
    if (!username || !password || !confirmPassword) {
      return res.render('register', {
        errorMessage: 'Vui lòng điền đầy đủ thông tin',
        successMessage: null
      });
    }

    // Check password confirmation
    if (password !== confirmPassword) {
      return res.render('register', {
        errorMessage: 'Mật khẩu xác nhận không khớp',
        successMessage: null
      });
    }

    // Register user
    const result = await authenticationService.register(username, password);

    if (result.success) {
      // Auto login after registration
      req.session.loggedUser = result.user;
      return res.render('register', {
        errorMessage: null,
        successMessage: 'Đăng ký thành công! Đang chuyển hướng...',
        redirect: '/characters'
      });
    } else {
      return res.render('register', {
        errorMessage: result.message,
        successMessage: null
      });
    }
  } catch (error) {
    console.error('Error in registration:', error);
    res.render('register', {
      errorMessage: 'Có lỗi xảy ra khi đăng ký. Vui lòng thử lại.',
      successMessage: null
    });
  }
});

module.exports = router;












