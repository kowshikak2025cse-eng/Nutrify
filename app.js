const express=require('express');
const helmet=require('helmet');
const cors=require('cors');

//Getting routes config
const userRoutes=require('./routes/userRoutes');
const foodRoutes=require('./routes/foodRoutes');
const trackRoutes=require('./routes/trackRoutes');

//Creating server
const app=express();


//Applying middleware and security to all routes
app.use(express.json());
app.use(helmet());
app.use(cors());

//Routes
app.use("/api/users",userRoutes);
app.use("/api/foods", foodRoutes);
app.use("/api/tracks",trackRoutes);

module.exports=app;

