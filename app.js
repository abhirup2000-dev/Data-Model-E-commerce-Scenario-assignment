require('dotenv').config()
const express = require('express')
const path = require('path')
const app = express()

// DB
const ConnectDatabase = require('./app/config/dbconfig')
ConnectDatabase()

app.use(express.json())
app.use(express.urlencoded({extended:true}))

app.set('view engine', 'ejs')
app.set('views', 'views')

//serves static files
app.use("uploads", express.static(path.join(__dirname, "/uploads")));
app.use('/uploads', express.static('uploads'));
app.use(express.static(path.join(__dirname, 'public')))

app.use(require('./app/routes/index'))


const port = 4007

app.listen(port, (err)=>{
  if(err){
    console.log(`failed to start the server ${err} `)
  }
  console.log(`Server running on port http:/localhost:${port}`)
})