import express from 'express';
const app = express();

import productRouter from './product/product.router.js';

app.use(express.json());
app.use(express.urlencoded({ extended: true }));


app.use('/product', productRouter);

app.listen(3000);