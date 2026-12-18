import { configureStore } from '@reduxjs/toolkit'
import coursesReducer from './courses/coursesSlice'
import catalogReducer from './courses/catalogSlice'
import homeReducer from './courses/homeSlice'
import coursePageReducer from './courses/coursePageSlice'
import adminReducer from './admin/adminSlice'
import instructorDashboardReducer from './instructor/instructorSlice'

export const store = configureStore({
  reducer: {
    courses: coursesReducer,
    catalog: catalogReducer,
    homeDiscovery: homeReducer,
    coursePage: coursePageReducer,
    admin: adminReducer,
    instructorDashboard: instructorDashboardReducer,
  },
})
