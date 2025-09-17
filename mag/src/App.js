import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import "./App.css";
import Produit from "./components/product";
import ViewPage from "./components/view";
import Cq from "./components/cq";
import AC from "./components/ac";
import Mouvement from "./components/mouvement";
import Login from "./components/auth/login"
import Register from "./components/auth/register"
import PrivateRoute from "./PrivateRoute";
import Layout from "./components/layout";
import ChangePassword from "./components/auth/ChangePassword";
import ProductCatalog from "./components/ProductCatalog";
import UsersManagement from "./components/UsersManagement";
import AdminETQ from "./components/adminETQ";
import "./components/animista.css";
import Etiquette from "./components/etiquette";


function App() {

  


  return (
    <Router>
      <div className="App">
        
        <div className="color-change-2x h-screen flex items-center justify-center">
        <Routes>
          
          <Route path="/login" element={<Login />} />


          <Route element={<PrivateRoute allowedRoles={["cq","ac", "mag", "admin"]} />}>
            <Route path="/change-password" element={
                <ChangePassword />
            } />
          </Route>
          


          <Route element={<PrivateRoute allowedRoles={["ac", "admin"]} />}>
            <Route path="/ac" element={
              <Layout>
                <AC />
              </Layout>
            } />
          </Route>


          <Route path="/" element={
            <Layout>
              <ViewPage />
            </Layout>
          }/>

          <Route element={<PrivateRoute allowedRoles={["mag", "admin"]} />}>
            <Route path="/mouvement" element={
            <Layout>
              <Mouvement />
            </Layout>
          } />

            <Route path="/etiquette" element={
            <Layout>
              <Etiquette />
            </Layout>
            } />
          </Route>

          <Route element={<PrivateRoute allowedRoles={["admin"]} />}>
            <Route path="/produit" element={
              <Layout>
                <Produit />
              </Layout>
            } />
            
            
            <Route path="/catalog" element={
              <Layout>
                <ProductCatalog />
              </Layout>
            } />
            
            <Route path="/users" element={
              <Layout>
                <UsersManagement />
              </Layout>
            } />
            
            <Route path="/adminETQ" element={
              <Layout>
                <AdminETQ />
              </Layout>
            } />


          </Route>

          <Route element={<PrivateRoute allowedRoles={["cq", "admin"]} />}>
            <Route path="/cq" element={
              <Layout>
                <Cq />
              </Layout>
            } />
          </Route>

          <Route element={<PrivateRoute allowedRoles={["admin"]} />}>
            <Route path="/register" element={
                <Register />
            } />
          </Route> 

        </Routes>
        </div>
      </div>
    </Router>
  );
}

export default App;

