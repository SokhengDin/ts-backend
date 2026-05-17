import { Layer } from "effect";
import { DatabaseLive } from "./core/database";
import { DepartmentServiceLive } from "./services/DepartmentService";
import { ShiftServiceLive } from "./services/ShiftService";
import { EmployeeServiceLive } from "./services/EmployeeService";
import { AttendanceServiceLive } from "./services/AttendanceService";
import { LeaveServiceLive } from "./services/LeaveService";

const ServicesLayers = Layer.mergeAll(
    DepartmentServiceLive,
    ShiftServiceLive,
    EmployeeServiceLive,
    AttendanceServiceLive,
    LeaveServiceLive,
)

export const AppLayer = ServicesLayers.pipe(Layer.provide(DatabaseLive))