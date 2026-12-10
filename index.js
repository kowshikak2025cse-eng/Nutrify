const express=require('express');
const mongoose=require('mongoose');
const bcrypt=require('bcrypt');
const jwt=require('jsonwebtoken');
const userModel=require('./schemas/userSchema');
const foodModel=require('./schemas/foodSchema');
const trackModel=require('./schemas/trackSchema');
require('dotenv').config();
const helmet=require('helmet');
const limiter=require('express-rate-limit');
const cors=require('cors')
//Creating a Server
const app=express();
app.use(express.json())
app.use(helmet())
app.use(cors())
const rateLimit=limiter.rateLimit({windowMs:5*60*1000,limit:5,message:"Please try after 5 min"})

app.use("/login",rateLimit)
app.use("/register",rateLimit)

//Middleware
function middleware(req,res,next){
    let auth=req.headers.authorization;
    if(!auth)
    {
        res.status(401).send({"message":"Unauthorized User"})
    }
    else
    {
        let token=auth.split(" ")[1];
        if(!token)
        {
            res.status(401).send({"message":"Unauthorized User"})
        }
        else
        {
            jwt.verify(token,process.env.secret_key,(err,success)=>{
                if(success)
                {
                    req.user=success;
                    console.log(success)
                    next()
                }
                else
                {
                    res.status(401).send({"message":"Invalid Token"})
                }
            })
        }
    }
}
//Auth Middleware
function AuthMiddleware(req,res,next)
{
    if(req.user.role!="admin"){
        res.status(401).send({"message":"Only admins are allowed"})
    }
    else
    {
        next()
    }

}
//Register Endpoint
app.post('/register',(req,res)=>{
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
})

//Login Endpoint
app.post("/login",async(req,res)=>{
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
                    jwt.sign({id:data._id,role:data.role,email:data.email},process.env.secret_key,(err,token)=>{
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
})
//See all Foods Endpoint
app.get("/foods",middleware,async(req,res)=>{
    try{
        let data=await foodModel.find();
        res.send(data);
    }
    catch(err)
    {
        console.log(err)
    }
})

//Searching a specific food item
app.get("/foods/:name",middleware,async (req,res)=>{
    let  userFood=req.params.name
    try{
        let data=await foodModel.find({name:{$regex:userFood,$options:'i'}})
        if(!data)
        {
            res.status(404).send({"message":"Food item not found"})
        }
        else
        {
        res.status(200).send(data)
        }
    }
    catch(err)
    {
        res.status(500).send({"message":"Server failed to load"});
        console.log(err);
    }
})

//User Adding food data into tracks
app.post("/addfoodTrack", middleware, async (req, res) => {
    try {
        const { foodId, date, quantity } = req.body;

        const data = await trackModel.create({
            userId: req.user.id,
            foodId,
            date,
            quantity
        });

        res.status(201).send({
            message: "Food item added to your track",
            track: data
        });
    }
    catch (err) {
        console.log("Add track error:", err);
        res.status(500).send({
            message: "Failed to add food to track"
        });
    }
});


app.get("/mytrack/:id", middleware, async (req, res) => {
    try {
        // Check whether requested ID belongs to logged-in user
        if (req.user.id !== req.params.id) {
            return res.status(403).send({
                message: "You can only view your own tracks"
            });
        }

        const data = await trackModel
            .find({ userId: req.user.id })
            .populate('foodId');

        res.status(200).json(data);
    }
    catch (err) {
        console.log("Track fetching error:", err);
        res.status(500).send({
            message: "Failed to load tracks"
        });
    }
});

app.get("/mytrack/:id/:date",middleware,async(req,res)=>{
    let id=req.params.id;
    let userDate=new Date(req.params.date);
    let stringDate=userDate.getDate()+"/"+(userDate.getMonth()+1)+"/"+userDate.getFullYear()
    
    try{
        let data=await trackModel.find({userId:id,date:stringDate}).populate('userId').populate('foodId')
        res.status(200).send(data)
    }
    catch(err)
    {
        res.status(500).send({"message":"Server failed to load"});
        console.log(err);
    }
})

//Users Endpoint
app.get("/users",middleware,AuthMiddleware,async(req,res)=>{
    try{
        let data=await userModel.find()
        res.status(200).send(data)
    }
    catch(err)
    {
        res.status(500).send({"message":"Server failed to load"});
        console.log(err);
    }
})
//Add new dish only by admin
app.post("/addNewDish",middleware,AuthMiddleware,async(req,res)=>{
    let foodCred=req.body;
    try{
        let data=await foodModel.create(foodCred);
        res.status(201).send({"message":"New dish added"})
    }
    catch(err)
    {
        res.status(500).send({"message":"Server failed to load"});
        console.log(err);
    }
})

//Connecting to Database
mongoose.connect(process.env.MONGO_URI)
.then(()=>console.log("Connected to Database"))
.catch((err)=>console.log(err))


//Assigning a PORT number
app.listen(process.env.port,()=>{
    console.log("Server is running on port 3000");
})