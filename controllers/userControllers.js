const bcrypt=require('bcrypt');
const jwt=require('jsonwebtoken');
const userModel=require('../models/userSchema');

//Register Endpoint
const Register=(req,res)=>{
    let userCred=req.body;
    try{
        bcrypt.hash(userCred.password,10,async(err,hpass)=>{
            userCred.password=hpass;
            let data=await userModel.create(userCred);
            res.status(201).send({"message":"User created"})
    })
    }
    catch(err)
    {
        console.log(err)
    }
    // userModel.create(userCred)
    // .then(()=>res.send("User created"))
    // .catch((err)=>console.log(err))
}

//Login Endpoint
const Login=async(req,res)=>{
    let userCred=req.body;
    try{
        let data=await userModel.findOne({email:userCred.email})
        if(!data)
        {
            res.send({"message":"User not found"})
        }
        else
        {
            bcrypt.compare(userCred.password,data.password,(err,success)=>{
                if(success)
                {
                    if(!process.env.secret_key){
                        return res.status(500).send({"message":"Server configuration error: secret_key missing"})
                    }
                    jwt.sign({id:data._id,role:data.role,email:data.email},process.env.secret_key,(err,token)=>{
                        if(err){
                            console.error("JWT sign error:",err.message)
                            return res.status(500).send({"message":"Token generation failed","error":err.message})
                        }
                        if(token)
                        {
                            res.send({"message":"User login success","Token":token})
                        }
                        else
                        {
                            res.send({"message":"Token not generated"})
                        }
                    })
                }
                else
                {
                    res.send({"message":"Incorrect password"})
                }
            })
        }
    }
    catch(err)
    {
        console.log(err)
    }
}

const User=async(req,res)=>{
    try{
        let data=await userModel.find()
        res.status(200).send(data)
    }
    catch(err)
    {
        res.status(500).send({"message":"Server failed to load"});
        console.log(err);
    }
}

module.exports={Login,Register,User};