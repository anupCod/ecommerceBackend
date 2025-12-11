import axios from "axios";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiResponse } from "../utils/api-response.js";
import { Order } from "../models/order.models.js";
import { ApiError } from "../utils/api-error.js";

export const initiatePaymentGateway = asyncHandler(async (req,res) => {
    const {amount,orderId,customer} = req.body 

    const payload = {
        return_url:process.env.RETURN_URL,
        website_url:process.env.WEBSITE_URL,
        amount:amount,
        purchase_order_id:String(orderId),
        purchase_order_name:"test",
        customer_info:customer,
        merchant_extra:"payment gateway"
    }

    let data;
    try {
        const response = await axios.post(
            `${process.env.KHALTI_BASE_URL}/epayment/initiate/`,
            payload,
            {
                headers:{
                    Authorization:`Key ${process.env.KHALTI_SECRET_KEY}`,
                    "Content-Type":"application/json",
                }
            }
        )
        data = response.data
    } catch(error) {
        console.error("Axios Error: ",error)
        throw new ApiError(500,"Payment initiation failed")
    }

    //updating order pidx
    const order = await Order.findById(orderId)
    if(!order){
        throw new ApiError(400,"Order doesnt exists")
    }
    order.payment.pidx = data?.pidx 
    await order.save()

    return res.status(200).json(
        new ApiResponse(
            200,
            {
                success:true,
                payment_url:data?.payment_url,
                pidx:data?.pidx,
                expires_in:1800
            }
        )
    )

})

export const khaltiCallback = asyncHandler(async (req,res) => {
    const {pidx,status,purchase_order_id} = req.query 
    return res.redirect(`/api/v1/payment/verify?pidx=${pidx}`)
})

export const verifyKhaltiPayment = asyncHandler(async(req, res) => {
    const { pidx } = req.query;

    let data;
    try {
        const response = await axios.post(
          `${process.env.KHALTI_BASE_URL}/epayment/lookup/`,
          { pidx },
          {
            headers: {
              Authorization: `Key ${process.env.KHALTI_SECRET_KEY}`,
              "Content-Type": "application/json"
            }
          }
        );
        data = response.data
    } catch(error) {
        console.error("Axios Error: ",error)
        throw new ApiError(500,"Payment Verification failed")
    }

    const order = await Order.findOne({"payment.pidx":pidx})
    if(!order){
        throw new ApiError(409,"Order doesn't exists")
    }
    // FINAL STATUS
    if (data.status === "Completed") {
      
      // Update your order as paid
      if(data.total_amount !== order.totalAmount){
        throw new ApiError(400,"Payment amount mismatch")
      }
      if (order.payment.paymentStatus === "paid") {
        throw new ApiError(400,"Payment status is already verified")
      }

      order.payment.paymentStatus = "paid"
      order.payment.transactionId = data.transaction_id
      order.payment.paidAt = new Date()
      order.payment.fee = data.fee
      order.orderStatus = "confirmed"
      order.events.push({
        status:"confirmed",
        message:"Pending to Confirmed status update",
        createdAt:new Date()
      })

      await order.save()

      return res.json({
        success: true,
        status: data.status,
        transaction_id: data.transaction_id,
        total_amount: data.total_amount
      });
    }

    order.payment.paymentStatus = "failed"
    order.orderStatus = "cancelled"
    order.events.push({
        status:"cancelled",
        message:"Pending to cancelled status update",
        createdAt:new Date()
    })
    await order.save()

    return res.json({
      success: false,
      status: data.status,
      message: "Payment not successful"
    });
})

export const getPaymentReceipt = asyncHandler(async (req,res) => {
    const {orderId} = req.params 
    if(!orderId){
        throw new ApiError(500,"orderId is required to generate receipt")
    }

    //check order availabilty
    const order = await Order.findById(orderId).populate("userId")
    if(!order){
        throw new ApiError(400,"Order doesn't exists")
    }

    if(order.payment.paymentStatus !== "paid"){
        throw new ApiError(400,"Payment not completed yet")
    }

    //sending receipt data needed
    return res 
        .status(200)
        .json(
            new ApiResponse(
                200,
                {
                    customerEmail:order.userId.email,
                    orderNo:order.orderNo,
                    items:order.items,
                    shipping:order.shipping,
                    payment:order.payment,
                    totalAmount:order.totalAmount,
                    totalItems:order.totalItems,
                    currency:order.currency,
                    orderStatus:order.orderStatus,
                    date:order.createdAt
                }
            )
        )
})