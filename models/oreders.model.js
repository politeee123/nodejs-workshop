const mongoose = require('mongoose');
const { Schema } = mongoose;

const orderSchema = new Schema({
    productid: { type: Schema.Types.ObjectId, ref: 'products', required: true },
    productname :{ type:String }
    
},{
    timestamps : true
});

module.exports = mongoose.model('orders', orderSchema,);