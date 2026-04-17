# 🚴 Velox Berlin — On-demand Ebike Delivery Platform

A full-stack logistics platform built to demonstrate solving a real gap in the German market — no Porter/Lalamove equivalent exists in Germany.

## Apps

| App | Tech | Description |
|-----|------|-------------|
| `/customer` | React Native (Expo) | Book deliveries, live tracking, order history |
| `/courier` | React Native (Expo) | Accept orders, confirm pickup/delivery, earnings |
| `/admin` | React (Web) | Live orders, courier management, revenue stats |

## Tech Stack
- **Frontend:** React Native (Expo) + React (Web)
- **Backend:** Supabase (PostgreSQL + Realtime + Auth)
- **Payments:** Stripe Connect (integrated)
- **Maps:** Google Maps SDK
- **Real-time:** Supabase Realtime subscriptions

## Features
- 📦 Customer books delivery with upfront pricing (€3 base + €1.20/km)
- 🚴 Courier goes online, sees pending orders, accepts in real-time
- 🗺 Live order tracking updates instantly across both apps
- 💶 Automatic earnings calculation (80% to courier, 20% platform)
- 🖥 Admin dashboard with live order feed and courier approval

## Market Context
Built as a portfolio project demonstrating a real business opportunity — Germany has no Porter/Lalamove equivalent for on-demand goods delivery with a driver. Target market: Berlin, starting with ebike couriers.
