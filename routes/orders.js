var express = require('express');
var router = express.Router();
var orderSchema = require('../models/oreders.model.js');
var sendResponse = require('../utils/response.js')

router.get('/',async function(req,res,next) {
    try{
        let orders = await orderSchema.find({})
        sendResponse(res,200,"Success",orders)
    }catch{
        sendResponse(res,500,"เกิดข้อผิดพลาด")
    }
})

module.exports = router;
