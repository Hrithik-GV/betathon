# 3D Human Model Directory

Place the compiled `human.glb` asset created by Member 3 at:

`frontend/public/models/human.glb`

## Expected Scene Conventions (Optional but Supported)
- When `/models/human.glb` is present, BODYVERSE automatically loads it in place of the minimal anatomical placeholder.
- If organ meshes inside `human.glb` include any of the following substrings in their node or material name (case-insensitive), the viewer enables direct click selection and physiological tinting:
  - `brain` / `cranium` / `neural`
  - `heart` / `cardio`
  - `lung` / `pulmonary` / `respiratory`
  - `liver` / `hepatic`
  - `kidney` / `renal`
  - `gut` / `stomach` / `intestine` / `digestive`
