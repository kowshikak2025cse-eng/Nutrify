const app=require('./app');
const connectDb=require('./config/db');
require('dotenv').config();

const startServer=()=>{
    connectDb();
    app.listen(process.env.PORT||3000,()=>{
    console.log(`Server is running  on Port ${process.env.PORT||3000}`);
})
}

startServer();