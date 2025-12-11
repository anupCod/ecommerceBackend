import Mailgen from "mailgen"
import nodemailer from "nodemailer"

export const sendMail = async (options) => {
    const mailGenerator = new Mailgen({
        theme:"default",
        product:{
            name:"EcommerceApp",
            link:"https://ecommerceapp.com.np"
        }
    })

    const emailTextual = mailGenerator.generatePlaintext(options.mailgenContent)
    const emailHtml = mailGenerator.generate(options.mailgenContent)

    const transporter = nodemailer.createTransport({
        host:process.env.MAILTRAP_SMTP_HOST,
        port:process.env.MAILTRAP_SMTP_PORT,
        auth:{
            user:process.env.MAILTRAP_SMTP_USER,
            pass:process.env.MAILTRAP_SMTP_PASS,
        }
    })
    
    const mail = {
        from:"mail.ecommerce@gmail.com",
        to:options.email,
        subject:options.subject,
        text:emailTextual,
        html:emailHtml
    }

    try {
        await transporter.sendMail(mail)
    } catch(error) {
        console.error("Mailtrap credentials not valid in .env file")
        console.error(error)
    }

}

export const verificationMailGenContent = (username,verificationUrl) => {
    return {
        body:{
            name:username,
            intro:"Welcome to our app! We are excited to have you on our board",
            action:{
                instructions:"To verify your email, please click on following link or button",
                button:{
                    color:"#ee22",
                    text:"Confirm your email",
                    link:verificationUrl,
                }
            },
            outro:"Need help, or have questions? If yes ! reply to this mail , we'd love to help you"
        }
    }
}

export const forgotPasswordMailContent = (username,passwordResetUrl) => {
    return {
        body:{
            name:username,
            intro:"We got request to reset the password of your account",
            action:{
                instructions:"To reset your password, please click on following link or button",
                button:{
                    color:"#ee22",
                    text:"Reset password",
                    link:passwordResetUrl,
                }
            },
            outro:"Need help, or have questions? If yes ! reply to this mail , we'd love to help you"
        }
    }
}