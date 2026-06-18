# Equipment Health Monitoring Dataset Guide (Precision Scaled)

This dataset represents a precision-scaled telemetry database of exactly **14,447 rows** representing operational telemetry across 6 refinery machines.

## Feature Dimensions
1. **Timestamp**: Continuous date and time (YYYY-MM-DD HH:MM:SS format).
2. **Machine_Name**: specific machine asset identifier:
   - *LPG Pump B*, *Vacuum Column*, *Compressor C2*, *Feed Pump A*, *Crude Heater*, *HDS Reactor*.
3. **Temperature_C**: Casing temperature in Degrees Celsius.
4. **Vibration_mms**: RMS bearing vibration velocity in mm/s.
5. **Pressure_bar**: Operating line pressure in bar.
6. **Speed_RPM**: Impeller / rotor speed in RPM.
7. **Flow_Rate_m3h**: Mass flow rate in cubic meters per hour.
8. **Voltage_V**: Drive motor voltage.
9. **Current_A**: Motor draw current in Amperes.
10. **Maintenance_Flag**: Binary tag representing offline state (`1`) or online state (`0`).
11. **RUL_Hours**: Remaining Useful Life in hours.
