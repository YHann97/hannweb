import React from 'react'
import NavBar from '../components/Navbar/NavBar'
import Footer from '../components/Footer/Footer'
import Scholastic from '../components/BlogCarousel/Scholastic'
import Expanding from '../components/BlogCarousel/Expanding'
import ServantLeader from '../components/BlogCarousel/ServantLeader'


const portfolio = () => {
  return (
    <main>
    <NavBar/>
    <Scholastic/>
    <Expanding/>
    <ServantLeader/>
    <Footer/>
    </main>
  )
}

export default portfolio
