const express = require("express")
const router = express.Router()
const User = require('../model/taskModel.js')
const generateToken = require('../utils/index.js')
const bcrypt = require('bcryptjs')
const verifyToken = require('../middleware/index.js')
const nodemailer = require('nodemailer')

router.get('/test', (req, res) => {
    res.json({ message: "Api testing successFully" })
})

// create a user email and password
router.post('/user', async (req, res) => {
    const { email, password } = req.body;

    const existingUser = await User.findOne({ email });

    if (!existingUser) {
        const hasedPassword = await bcrypt.hash(password, 10);

        const newUser = new User({ email, password: hasedPassword });
        await newUser.save();

        return res.status(201).json({ message: "User created" })
    }

    res.status(404).json({ message: "user an already Exists" })
})

// user authentication
router.post('/authenticate', async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ message: "Email and Password are required" });
    }

    const user = await User.findOne({ email });

    if (!user) {
        return res.status(404).json({ message: "user not found" })
    }

    const ismatch = await bcrypt.compare(password, user.password)

    if (!ismatch) {
        return res.status(401).json({ message: "Incorrect Password" })
    }

    const token = generateToken(user);
    res.json({ token })

})

//protected data
router.get('/data', verifyToken, (req, res) => {
    res.json({ message: `welcome, ${req.user.email}! this is proteced data` })
})

//Password >reset
router.post('/reset-password', async (req, res) => {
    try {
        const { email } = req.body;

        // Check if email provided
        if (!email) {
            return res.status(400).json({ message: "Email is required" });
        }

        const user = await User.findOne({ email });

        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        const token = Math.random().toString(36).slice(-8);
        user.resetPasswordToken = token;
        user.resetPasswordExpires = Date.now() + 3600000; // 1 hour
        await user.save();

        // Nodemailer Transporter
        const transporter = nodemailer.createTransport({
            host: "smtp.gmail.com",
            port: 587,
            secure: false,
            auth: {
                user: "devi030300@gmail.com",
                pass: process.env.GMAIL_APP_PASSWORD
            }
        });

        const message = {
            from: "devi030300@gmail.com",
            to: user.email,
            subject: "Password Reset Request",
            text: `You requested a password reset.\nYour reset token is: ${token}`
        };

        transporter.sendMail(message, (err, info) => {
            if (err) {
                console.log("MAIL ERROR:", err);
                return res.status(500).json({
                    message: "Email not sent",
                    error: err.message
                });
            }
            return res.status(200).json({ message: "Email sent successfully" });
        });

    } catch (error) {
        console.error("RESET PASSWORD ERROR:", error);
        return res.status(500).json({
            message: "Server error",
            error: error.message
        });
    }
});

router.post('/rest-password/:token', async (req, res) => {
    const { token } = req.params;
    const { password } = req.body;

    const user = await User.findOne({
        resetPasswordToken: token,
        resetPasswordExpires: { $gt: Date.now() }
    });

    if (!user) {
        return res.status(404).json({ message: "invalid token" })
    }
    const hashpassword = await bcrypt.hash(password, 10);
    user.password = hashpassword;
    user.resetPasswordToken = null;
    user.resetPasswordExpires = null;

    await user.save();
    res.json({ message: "password reset succesfully" })
})

module.exports = router;