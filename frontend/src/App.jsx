import { Route, createBrowserRouter, createRoutesFromElements, RouterProvider } from "react-router-dom";
import MainLayout from "./layouts/MainLayout.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import RegisterPage from "./pages/RegisterPage.jsx";
import LookForRoutesPage from "./pages/LookForRoutesPage.jsx";
import ProfilePage from "./pages/ProfilePage.jsx";
import MyRoutesPage from "./pages/MyRoutesPage.jsx";
import MyReservationsPage from "./pages/MyReservationsPage.jsx";
import NotFoundPage from "./pages/NotFoundPage.jsx";
import DriverProfilePage from "./pages/DriverProfilePage.jsx";
import PassengerProfilePage from "./pages/PassengerProfilePage.jsx";
import RouteReservationsPage from "./pages/RouteReservationsPage.jsx";
import ChatsPage from "./pages/ChatsPage.jsx";
import ChatPage from "./pages/ChatPage.jsx";


const router = createBrowserRouter(
    createRoutesFromElements(
        <Route path="/" element={<MainLayout />}>
            <Route index                                   element={<LookForRoutesPage />} />
            <Route path="/login"                           element={<LoginPage />} />
            <Route path="/register"                        element={<RegisterPage />} />
            <Route path="/profile"                         element={<ProfilePage />} />
            <Route path="/my-routes"                       element={<MyRoutesPage />} />
            <Route path="/my-routes/:routeId/reservations" element={<RouteReservationsPage />} />
            <Route path="/my-reservations"                 element={<MyReservationsPage />} />
            <Route path="/driver/:id"                      element={<DriverProfilePage />} />
            <Route path="/passenger/:id"                   element={<PassengerProfilePage />} />
            <Route path="/chats"                           element={<ChatsPage />} />
            <Route path="/chats/:userId"                   element={<ChatPage />} />
            <Route path="*"                                element={<NotFoundPage />} />
        </Route>
    )
);

const App = () => {
    return (
        <>
            <RouterProvider router={router} />
        </>
    );
};

export default App;