var express = require('express');
var router = express.Router();
var productSchema = require('../models/product.model.js');
var orderSchema = require('../models/oreders.model.js');
var sendResponse = require('../utils/response.js')

function invalidMessage(error) {
    let err = error.errors ? Object.values(error.errors)[0] : error;
    if (err.name === 'CastError') {
        let field = err.path === 'stock' ? "stock ต้องเป็นตัวเลข" : err.path + " รูปแบบไม่ถูกต้อง";
        return "ข้อมูลไม่ถูกต้อง " + field;
    }
    return "ข้อมูลไม่ถูกต้อง " + err.message;
}

router.get('/',async function(req,res,next) {
    try{
        let products = await productSchema.find({})
        sendResponse(res,200,"Success",products)
    }catch{
        sendResponse(res,500,"เกิดข้อผิดพลาด")
    }
})

router.get('/:id',async function(req,res,next) {
    let {id} = req.params;
    try{
        let products = await productSchema.findById(id)

        if(!products){
            return sendResponse(res,400,"ไม่มีproductในร้านค้า",null)
        }
        sendResponse(res,200,"Success",products)
    }catch(error){
        if (error.name === 'CastError') {
            return sendResponse(res,400,"ไม่มีproductในร้านค้า",null)
        }
        sendResponse(res,500,"เกิดข้อผิดพลาด",null)
    }
})

router.post('/',async function(req, res,next) {
    try {
        let {name,stock} = req.body;

        if (stock == null || stock === "") {
            stock = 0;
        }

        let products = new productSchema({
            name: name,
            stock: stock
        })
        await products.save();

        sendResponse(res,201,"Success",products)
    } catch (error) {
        if (error.name === 'ValidationError') {
            return sendResponse(res,400,invalidMessage(error),null)
        }
        sendResponse(res,500,"เกิดข้อผิดพลาด",null)
    }
})

router.put('/:id',async function(req,res,next) {
    let {id} = req.params;
    let {name,stock} = req.body
    let update = {}
    if (name !== undefined) update.name = name
    if (stock !== undefined) update.stock = stock
    try{
        let products = await productSchema.findByIdAndUpdate(id,update,{ new: true, runValidators: true })

        if(!products){
            return sendResponse(res,400,"ไม่มีproductในร้านค้า",null)
        }
        sendResponse(res,200,"Success",products)
    }catch(error){
        if (error.name === 'ValidationError') {
            return sendResponse(res,400,invalidMessage(error),null)
        }
        if (error.name === 'CastError') {
            if (error.path === '_id') {
                return sendResponse(res,400,"ไม่มีproductในร้านค้า",null)
            }
            return sendResponse(res,400,invalidMessage(error),null)
        }
        sendResponse(res,500,"เกิดข้อผิดพลาด",null)
    }
})

router.delete('/:id',async function(req,res,next) {
    let {id} = req.params;
    try{
        let hasOrder = await orderSchema.exists({ productid: id })
        if(hasOrder){
            return sendResponse(res,400,"ลบไม่ได้ เพราะ product นี้มี order อยู่",null)
        }

        let products = await productSchema.findByIdAndDelete(id)

        if(!products){
            return sendResponse(res,400,"ไม่มีproductในร้านค้า",null)
        }
        sendResponse(res,200,"Success",products)
    }catch(error){
        if (error.name === 'CastError') {
            return sendResponse(res,400,"ไม่มีproductในร้านค้า",null)
        }
        sendResponse(res,500,"เกิดข้อผิดพลาด",null)
    }
})

router.get('/:id/orders',async function(req,res,next) {
    let {id} = req.params;
    try{
        let exist = await productSchema.exists({ _id: id })
        if(!exist){
            return sendResponse(res,400,"ไม่มีproductในร้านค้า",null)
        }

        let orders = await orderSchema.find({ productid: id })
        sendResponse(res,200,"Success",orders)
    }catch(error){
        if (error.name === 'CastError') {
            return sendResponse(res,400,"ไม่มีproductในร้านค้า",null)
        }
        sendResponse(res,500,"เกิดข้อผิดพลาด",null)
    }
})

router.post('/:id/orders',async function(req, res,next) {
    try {
        let {id} = req.params;
        let products = await productSchema.findOneAndUpdate(
            { _id: id, stock: { $gte: 1 } },
            { $inc: { stock: -1 } },
            { new: true }
        )
    
        if (!products) {
            let exist = await productSchema.exists({ _id: id });
            if (!exist) return sendResponse(res,400,"ไม่มีใน product ในร้านค้า",null);
            return sendResponse(res,400,"สินค้าหมด stock",null)
        }

        let orders = new orderSchema({
            productid : products._id,
            productname : products.name
        })
        try {
            await orders.save();
        } catch (error) {
            await productSchema.updateOne({ _id: id }, { $inc: { stock: 1 } });
            throw error;
        }

        sendResponse(res,201,"Success",orders)
    } catch (error) {
        if (error.name === 'CastError') {
            return sendResponse(res,400,"ไม่มีใน product ในร้านค้า",null)
        }
        sendResponse(res,500,"เกิดข้อผิดพลาด",null)
    }
})

module.exports = router;
