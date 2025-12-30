import express from 'express'
import axios from 'axios'
import NodeCache from 'node-cache'
import rateLimit from 'express-rate-limit'
import 'dotenv/config'

const app=express()
const port=process.env.PORT || 3000
const api_key=process.env.WEATHER_API_KEY

const myCache=new NodeCache({stdTTL:600})

// Rate limiter
const limiter=rateLimit({
    windowMs:15*60*1000,
    max:50,
    message:"Too many requests from this IP,Try again",
    standardHeaders:true,
    legacyHeaders:false,
})
app.use(limiter)
app.use(express.json())
app.get('/weather/:city',async(req,res) =>{
    const city=req.params.city

    try {
        // check chache
        if(myCache.has(city)){
            console.log("Cache Hit")
            return res.json(myCache.get(city))
        }
        console.log("Cache Miss")
        const url=`https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${api_key}&units=metric`
        const respose=await axios.get(url)
        const weatherData=respose.data

        // Send data back to user
        const cleanData={
        city:weatherData.name,
        temperature:weatherData.main.temp+ "°C",
        description:weatherData.weather[0].description,
        humidity:weatherData.main.humidity+"%",
        windSpeed:weatherData.wind.speed+"m/s",
        source:"API"
        }
       myCache.set(city, { ...cleanData, source: "Cache Memory" })
        res.json(cleanData)
    } catch (error) {
        if(error.respose)
            // API responded with an error
            res.status(error.respose.status).json({message:error.respose.data.message})

        else 
            // network error or server crash
        res.status(500).json({message:"Error fetching weather data"})
    }
})

app.listen(port,()=>{
    console.log(`Weather Service running on http://localhost:${port}`)
})