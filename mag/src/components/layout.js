import React from "react";
import Navbar from "./navbar"; // Assume you have a Navbar component

function Layout({ children }) {
    
        return (
            <>
                <Navbar/>
                <main>{children}</main>
            </>
        );
}

export default Layout;