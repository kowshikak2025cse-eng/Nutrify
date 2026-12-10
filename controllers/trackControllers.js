const trackModel=require('../models/trackSchema');

const myTrack=async (req, res) => {
    try {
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
}

const myTrackDate=async(req,res)=>{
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
}

const addFoodTrack=async (req, res) => {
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
}

module.exports={addFoodTrack,myTrack,myTrackDate};

