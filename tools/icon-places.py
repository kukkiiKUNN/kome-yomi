# DMGを開いたときの、背景とアイコンの場所を決める（.DS_Store を作る）
import sys, datetime, struct
from ds_store import DSStore
from mac_alias import Alias
from mac_alias.alias import VolumeInfo, TargetInfo, ALIAS_FIXED_DISK, ALIAS_KIND_FILE

out, image, back_id, file_id = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
with open(image, "rb") as f:
    f.seek(1024 + 16)
    made = datetime.datetime(1904, 1, 1, tzinfo=datetime.timezone.utc) + datetime.timedelta(seconds=struct.unpack(">I", f.read(4))[0])

name = "KomeYomi"
volume = VolumeInfo(name, made, b"H+", ALIAS_FIXED_DISK, 0, b"\0\0")
target = TargetInfo(ALIAS_KIND_FILE, "back.tiff", back_id, file_id, made, b"\0\0\0\0", b"\0\0\0\0")
target.folder_name = ".background"
target.carbon_path = f"{name}:.background:\0back.tiff"
target.posix_path = "/.background/back.tiff"
volume.posix_path = f"/Volumes/{name}"
alias = Alias(volume=volume, target=target)

with DSStore.open(out, "w+") as d:
    d["."]["bwsp"] = {"ShowStatusBar": False, "ShowToolbar": False, "ShowTabView": False, "ShowPathbar": False, "ShowSidebar": False, "ContainerShowSidebar": False, "PreviewPaneVisibility": False, "SidebarWidth": 0, "WindowBounds": "{{400, 260}, {600, 428}}"}
    d["."]["icvp"] = {"viewOptionsVersion": 1, "backgroundType": 2, "backgroundImageAlias": alias.to_bytes(), "backgroundColorRed": 0.95, "backgroundColorGreen": 0.94, "backgroundColorBlue": 0.98, "gridOffsetX": 0.0, "gridOffsetY": 0.0, "gridSpacing": 100.0, "arrangeBy": "none", "showIconPreview": False, "showItemInfo": False, "labelOnBottom": True, "textSize": 13.0, "iconSize": 112.0, "scrollPositionX": 0.0, "scrollPositionY": 0.0}
    d["."]["vSrn"] = ("long", 1)
    d["KomeYomi.app"]["Iloc"] = (160, 190)
    d["Applications"]["Iloc"] = (440, 190)
