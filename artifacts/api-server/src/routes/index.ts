import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import usersRouter from "./users";
import machinesRouter from "./machines";
import inventoryRouter from "./inventory";
import purchaseRequestsRouter from "./purchase_requests";
import maintenanceRouter from "./maintenance";
import productionRouter from "./production";
import dashboardRouter from "./dashboard";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(usersRouter);
router.use(machinesRouter);
router.use(inventoryRouter);
router.use(purchaseRequestsRouter);
router.use(maintenanceRouter);
router.use(productionRouter);
router.use(dashboardRouter);

export default router;
