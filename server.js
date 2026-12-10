const app=require('./app');
const connectDb=require('./config/db');
require('dotenv').config();

const startServer=()=>{
    connectDb();
    app.listen(process.env.port,()=>{
    console.log(`Server is running  on Port ${process.env.port}`);
})
}

startServer();