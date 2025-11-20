import express from "express";
import {  fetchUsers, login, loginPage, logout, register } from "../controllers/dashboard/authController.js";
export const authRoute = express.Router();
// authRoute.post('/login' , login);
authRoute.post("/register" , register);
authRoute.post("/login" , login);
authRoute.get('/login' , loginPage);
authRoute.get('/logout' , logout);
authRoute.get('/users' , fetchUsers);
