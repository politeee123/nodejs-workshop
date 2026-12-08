const jwt = require('jsonwebtoken');
const sendResponse = require('../utils/response.js');

module.exports = (req, res, next) => {
    try {
        const token = req.headers.authorization.split("Bearer ")[1];
        const decoded = jwt.verify(token, process.env.JWT_KEY);
        req.auth = decoded;
        return next();
    } catch (error) {
        return sendResponse(res, 401, "ไม่มีสิทธิ์เข้าถึง กรุณา login");
    }
};
