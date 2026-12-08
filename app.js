var createError = require('http-errors');
var express = require('express');
var path = require('path');
var cookieParser = require('cookie-parser');
var logger = require('morgan');

var indexRouter = require('./routes/index');
var usersRouter = require('./routes/users');
var productRouter = require('./routes/products.js')
var orderRouter = require('./routes/orders.js')
var cors = require('cors');
var verifyToken = require('./middleware/jwt_decode.js');
var sendResponse = require('./utils/response.js');
require('dotenv').config();
require('./db.js');

var app = express();
app.use(cors());

// view engine setup
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'jade');

app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

app.use('/', indexRouter);
app.use('/api/v1', usersRouter);
app.use('/api/v1/products', verifyToken, productRouter);
app.use('/api/v1/orders', verifyToken, orderRouter);

// catch 404 and forward to error handler
app.use(function(req, res, next) {
  next(createError(404));
});

// error handler
app.use(function(err, req, res, next) {
  let status = err.status || 500;
  let message = "เกิดข้อผิดพลาด";

  if (status === 404) {
    message = "ไม่พบ API " + req.method + " " + req.originalUrl;
  } else if (err.type === 'entity.parse.failed') {
    message = "รูปแบบ JSON ใน body ไม่ถูกต้อง";
  } else if (status >= 500) {
    console.error(err);
  }

  return sendResponse(res, status, message, null);
});

module.exports = app;
