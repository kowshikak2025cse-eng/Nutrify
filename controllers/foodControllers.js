const foodModel=require('../models/foodSchema');

//See all Foods Endpoint
const Foods=async(req,res)=>{
    try{
        let data=await foodModel.find();
        res.send(data);
    }
    catch(err)
    {
        console.log(err)
    }
}

const Search=async (req,res)=>{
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
}

//Add new dish only by admin
let AddNewFood=async(req,res)=>{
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
}

module.exports={Foods,Search,AddNewFood};
