import React from 'react';
import ReactDOM from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';
import { router } from './router';
import './index.css';

// const apiKey = "sk-ak-v1-0653c4ab463ade1e1234567556a4cbfcb419e30fd035fe498e237b8dcc690987";

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <RouterProvider router={router} />
  </React.StrictMode>
);
