const mongoose=require('mongoose');

//Connecting to Database
const connectDb=async()=>{
    try{
    let data=await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected to Database")
    }
    catch(err)
    {
        console.log(err,"Failed to Connect with Mongodb")
    }
}

module.exports=connectDb;