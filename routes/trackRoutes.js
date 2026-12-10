const express=require('express');
const router=express.Router();

const {addFoodTrack,myTrack,myTrackDate}=require('../controllers/trackControllers');
const {middleware}=require('../middlewares/Authmiddleware');

router.post("/addfoodTrack",middleware,addFoodTrack)
router.get("/mytrack/:id",middleware,myTrack)
router.get("/mytrackdate/:id/:date",middleware,myTrackDate)

module.exports=router;