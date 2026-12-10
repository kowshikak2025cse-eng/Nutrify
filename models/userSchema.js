const mongoose=require('mongoose');
let userSchema=mongoose.Schema({
    name:{
        type:String,
        required:[true,"Name is required"],
        minlength:[3,"Atleast 3 char needed in name"]
    },
    Age:{
        type:Number,
        required:[true,"Age is Required"],
        min:[16,"Age should be atleast 16"]
    },
    email:{
        type:String,
        unique:[true,"Email already registered"],
        required:[true,"Please enter email id"]
    },
    password:{
        type:String,
        required:[true,"Password is required"],
        minlength:[8,"Password should be 8 char long"]
    },
    height:{
        type:Number,
        required:[true,"Height is Required"]
    },
    weight:{
        type:Number,
        required:[true,"Weight is Required"]
    },
    role:{
        type:String,
        required:[true,"Role is required"],
        enum:["user","admin"]
    }
},{timestamps:true})


let userModel=mongoose.model("Users",userSchema,"Users");

module.exports=userModel;