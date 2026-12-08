const mongoose = require('mongoose');
const { Schema } = mongoose;

const productSchema = new Schema({
    name: { type: String, required: [true, "กรุณากรอกชื่อสินค้า"], trim: true },
    stock: {
        type: Number,
        default: 0,
        required: [true, "กรุณากรอก stock"],
        min: [0, "stock ต้องไม่ติดลบ"],
        validate: { validator: Number.isInteger, message: "stock ต้องเป็นจำนวนเต็ม" },
    },
},{
    timestamps : true
});

module.exports = mongoose.model('products', productSchema,);
