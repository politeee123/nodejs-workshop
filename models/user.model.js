const mongoose = require('mongoose');
const { Schema } = mongoose;

const userSchema = new Schema({
    username: { type: String, unique: true },
    password: { type: String, select: false },
    name: { type: String },
    age: { type: Number },
    approved: { type: Boolean, default: false },
    phone : {type: String},
},{
    timestamps : true
});

module.exports = mongoose.model('users', userSchema,);
