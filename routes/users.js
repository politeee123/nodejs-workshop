var express = require('express');
var router = express.Router();
var userSchema = require('../models/user.model.js');
var multer = require('multer');
var sendResponse = require('../utils/response.js');
var bcrypt = require('bcrypt');
var jwt = require('jsonwebtoken');
var verifyToken = require('../middleware/jwt_decode.js');

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, './public/images');
  },
  filename: function (req, file, cb) {
    cb(null,new Date().getTime() + '-' + file.originalname);
  }
});

/* GET users listing. */
router.get('/users', verifyToken, async function(req, res, next) {
  try{
    let users = await userSchema.find();
    return sendResponse(res, 200, "Success", users);
  }catch(err){
    return sendResponse(res, 500, "เกิดข้อผิดพลาด");
  }
});

function isText(value) {
  return typeof value === 'string' && value.trim() !== '';
}

router.post('/login', async function(req, res, next){
  let {username,password} = req.body;

  if(!isText(username) || !isText(password)){
    return sendResponse(res, 400, "กรุณากรอก username และ password");
  }

  try{
    let user = await userSchema.findOne({ username: username }).select('+password');

    if(!user){
      return sendResponse(res, 400, "ไม่มีข้อมูลในระบบโปรดสมัครสมาชิก");
    }

    let match = await bcrypt.compare(password, user.password);
    if(!match){
      return sendResponse(res, 400, "username หรือ password ไม่ถูกต้อง");
    }

    if(!user.approved){
      return sendResponse(res, 401, "บัญชีของคุณยังไม่ได้รับการอนุมัติ");
    }

    let token = jwt.sign(
      { id: user._id, username: user.username },
      process.env.JWT_KEY,
      { expiresIn: '3h' }
    );

    return sendResponse(res, 200, "เข้าสู่ระบบสำเร็จ", { token: token });

  }catch(err){
    return sendResponse(res, 500, "เกิดข้อผิดพลาด");
  }
})

router.post('/register',async function(req, res, next){
  let {username,password,name,age,phone} = req.body;

  if(!isText(username) || !isText(password)){
    return sendResponse(res, 400, "กรุณากรอก username และ password");
  }

  try{
    let exist = await userSchema.findOne({ username: username });
    if(exist){
      return sendResponse(res, 400, "username นี้ถูกใช้แล้ว");
    }

    let hash = await bcrypt.hash(password, 10);

    let user = new userSchema({
      username:username,
      password:hash,
      name:name,
      age:age,
      phone:phone
    })

    await user.save()

    let data = user.toObject();
    delete data.password;

    return sendResponse(res, 201, "สมัครสมาชิกสำเร็จ", data);

  }catch(err){
    if (err.code === 11000) {
      return sendResponse(res, 400, "username นี้ถูกใช้แล้ว");
    }
    if (err.name === 'ValidationError') {
      return sendResponse(res, 400, "ข้อมูลไม่ถูกต้อง");
    }
    return sendResponse(res, 500, "เกิดข้อผิดพลาด");
  }
})

router.put('/users/:id/approve', verifyToken, async function(req, res, next){
  let {id} = req.params;

  try{
    let user = await userSchema.findByIdAndUpdate(id, {
      approved: true
    }, { new: true });

    if(!user){
      return sendResponse(res, 400, "ไม่พบผู้ใช้", null);
    }

    return sendResponse(res, 200, "อนุมัติผู้ใช้สำเร็จ", user);

  }catch(err){
    if (err.name === 'CastError') {
      return sendResponse(res, 400, "ไม่พบผู้ใช้", null);
    }
    return sendResponse(res, 500, "เกิดข้อผิดพลาด", null);
  }
})
// const upload = multer({ storage: storage });


// router.post('/', upload.single('image'), async function(req, res, next) {
//   let {name, age} = req.body;

//   let user = new userSchema({name,age})

//   await user.save();
//   res.send(user);
// });

// router.post('/', async function(req, res, next) {
//   let {name, age} = req.body;

//   let user = new userSchema({name,age})

//   await user.save();
//   res.send(user);
// });

module.exports = router;
