const express = require('express')
const mongoose = require('mongoose')
const dotenv = require('dotenv')
const routes = require('./router/taskRoutes.js')
dotenv.config();

const app = express();

app.use(express.json())

app.use('/api',routes)

// connect to mongoDb
mongoose.connect(process.env.MONGODB_URL)
  .then(() =>{
        app.listen(process.env.PORT,()=>{
     console.log(`Database connected and server on running port :${process.env.PORT}`);
    })
  })
  .catch(err => console.log(err));




