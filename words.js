/* words.js: the app in English and Mandarin. English is written where it is used, and is also the key to the Mandarin here.
   A sentence that is missing from this list simply stays in English. */
const Words = (() => {
  const ZH = {
    // when a device stops the graphics
    'The picture was cut off. Building the house again…': '画面中断了，正在重新建房…', 'This device has switched its 3D graphics off': '这台设备关闭了三维画面', 'Try again': '再试一次', 'If you ask for help, send this line: {code}': '需要帮助时，请附上这一行：{code}',
    'Close WeChat completely: swipe up from the bottom of the screen, pause, then flick WeChat away.': '完全关闭微信：从屏幕底部上滑并停住，再把微信划走。', 'Open the link to Maquette again.': '重新打开 Maquette 的链接。', 'If it happens again, press ··· at the top right and open the page in your browser.': '如果还是这样，点右上角“···”，选择在浏览器中打开。',
    'Close this browser completely, then open Maquette again.': '完全关闭浏览器，再重新打开 Maquette。', 'If it happens again, restart the device.': '如果还是这样，请重启设备。',
    // changing finishes and furniture, comparing two versions
    'Change': '更换', 'Change anything': '想换哪里？', 'Tap a wall, a floor or a piece of furniture. Or start with the whole house:': '点一下墙、地面或任意一件家具。也可以先从整栋房子开始：', 'That part stays as it is. Try a wall, the floor, the façade or a piece of furniture.': '这里不能更换。请点墙、地面、外墙或家具试试。',
    'How far': '应用范围', 'Whole house': '整栋房子', 'This room': '这个房间', 'This piece': '这一件', 'These': '这一组', 'Your changes': '你的改动', 'Start over': '全部还原', 'Back': '返回', 'As designed': '原设计', 'Remove': '移除', 'Removed': '已移除', 'Put it back': '放回去',
    'Compare': '对比', 'Compare with': '和哪个对比', 'Version {n}': '版本 {n}', 'Yours': '你的版本', 'Getting “{name}” ready…': '正在准备“{name}”…', 'Use this one': '用这个', 'Where one version ends and the other begins': '两个版本的分界线', 'Back to your version…': '正在回到你的版本…',
    // the house
    'Maquette was not allowed to read that file in this window. Drag it from Finder onto the window instead, or copy it in Finder and press Command-V here. If that is refused too, use the browser version.': '这个窗口没有权限读取该文件。请把它从“访达”拖到窗口里，或在“访达”中复制后在这里按 Command-V。如果仍然不行，请用浏览器版打开。',
    'Open the browser version': '打开浏览器版', 'Reason given: {why}': '系统给出的原因：{why}',
    'Build the house': '建成房子', 'Draw the walls first, with a gap for each door.': '请先画出墙，门的位置留个缺口。',
    'Open a drawing': '打开图纸', 'PDF, picture or SVG': 'PDF、图片或 SVG', 'Take a photo': '拍摄图纸', 'Sketch': '自己画一张', 'Save and send': '保存与发送', 'This house': '这栋房子',
    'Houses': '房子', 'Garden house': '花园住宅', 'My house': '我的房子', 'Save a film of the tour': '保存导览影片', 'One file anyone can open and walk through': '一个文件，谁都能打开并走进去看', 'Room names': '房间名称', 'Model studio': '模型工作室', 'See the artwork as a layered model': '把图案做成分层模型', 'Back to the house': '回到房子',
    // correcting a plan
    'The plan. Press a wall, window, door or room to change it.': '平面图。点一下墙、窗、门或房间就能修改。', 'Press a wall, window, door or room to change it.': '点一下墙、窗、门或房间就能修改。', 'Drag from one wall to another.': '从一面墙拖到另一面墙。', 'Drag it along the wall, or pull its ends.': '沿着墙拖动它，或拉动两端。', 'Drag a name to where that part of the room is.': '把名称拖到它在房间里的位置。', 'A new door or window goes where the dot is.': '新加的门窗会放在圆点处。',
    'Draw a wall': '画一面墙', 'Wall added. Drag again for another, or press Draw a wall to stop.': '墙已加好。继续拖动可再画一面，点“画一面墙”结束。', 'Wall, {n} m long': '墙，长 {n} 米', 'Add a door': '加一扇门', 'Add a window': '加一扇窗', 'Add a glass door': '加一扇玻璃门', 'Make an opening': '开一个门洞', 'Add a garage door': '加一扇车库门', 'Take this wall down': '拆掉这面墙', 'Close the wall here': '把这里封成墙',
    'Door': '门', 'Glass door': '玻璃门', 'Window': '窗', 'Opening': '门洞', 'Garage door': '车库门', 'Kind': '类型', 'Width': '宽度', 'm': '米', '{n} m': '{n} 米', 'Hang it on the other side': '换到另一侧开', 'Open it the other way': '反向开启',
    'What is this room?': '这是什么房间？', '{n}. Choose more than one for an open plan.': '{n}。开放空间可以多选。', '{name}?': '{name}？', 'House width in metres': '房子总宽（米）', 'House depth in metres': '房子总深（米）', 'Floor height in metres': '层高（米）', 'Floor height': '层高', 'Show the drawing': '显示原图', 'Start again': '恢复最初', 'There is no room for that here.': '这里放不下。', 'Without that wall this floor has no rooms.': '拆掉这面墙，这一层就没有房间了。',
    'Build the house with your corrections?': '要按修改重新建房吗？', 'Leave the house as it was': '不改，保留原来的房子',
    'Walls, windows, doors, rooms and size': '墙、窗、门、房间和尺寸', 'Choose another file': '另选文件', 'Furnished house': '精装房子', 'A plan becomes rooms you can walk through.': '平面图会变成可以走进去的房间。',
    'Correct plan': '修正平面图', 'Correct': '修正', 'Open drawing': '打开图纸', 'Open file': '打开图纸', 'Picture': '保存图片', 'Language': '语言', 'Time': '时间', 'Help': '帮助', 'Reset': '恢复最初', 'Drawing': '原图', 'What the buttons do': '按钮说明', 'Reset view': '复位视角', 'Comes up once you have moved the picture. Brings back the best view.': '移动画面后出现，按一下回到最佳视角。', 'Sheets': '层叠', 'Plan': '平面', 'Pins': '针雕', 'Soft': '圆润', 'House': '房子', 'The arrows change the order. The eye hides a layer.': '箭头调整顺序，眼睛隐藏图层。', 'The eye hides a part.': '眼睛隐藏某个部分。', 'At the top': '屏幕上方', 'In the menu': '菜单里', 'At the bottom': '屏幕下方',
    'The whole house. Drag to turn it, pinch or scroll to come closer.': '看整栋房子。拖动可以旋转，双指缩放或滚动滚轮可以拉近。', 'Lifts the floors apart. Press a floor to look down into it.': '把各层分开。点某一层，可以从上方看进去。', 'Puts you inside, at eye height. Press the floor to walk there.': '走进屋里，以人的视线高度观看。点地面就能走过去。', 'Shows you round, room by room. Nothing to press.': '自动带你逐个房间参观，不用操作。',
    'Drag to move the sun. The lamps come on at dusk. With real sunlight it follows the day you chose.': '拖动可以改变太阳的位置，傍晚灯会亮起。用真实日照时，以所选日期的日出日落为准。', 'The same house in six styles.': '同一栋房子，六种风格。', 'Swap the furniture, the floors, the walls or the outside.': '更换家具、地面、墙面或外立面。', 'Put right a wall, door, window or room that was misread.': '改正读错的墙、门、窗或房间。', 'Turns a PDF, photo or picture into a house.': '把 PDF、照片或图片变成房子。',
    'English or Mandarin. The button shows the one you would change to.': '中文或英文。按钮上显示的是将要切换到的语言。', 'Saves what you see now as a picture.': '把眼前的画面存成图片。', 'Live camera, sketching, your other houses, films and web pages.': '实时取景、手绘、其他房子、影片和网页。',
    'Outside': '外观', 'Floors': '楼层', 'Walk': '漫步', 'Tour': '导览', 'How to look at it': '观看方式', 'Which floor': '选择楼层', 'Time of day': '时间', 'Style': '风格', 'Menu': '菜单', 'Roof': '屋顶', 'Basement': '地下室', 'Floor {n}': '{n} 层', '{n} m²': '{n} 平方米', 'Terrace': '露台', 'Garden': '花园',
    'Reading page {n} of {m}…': '正在读取第 {n} 页，共 {m} 页…', 'Finding the walls…': '正在寻找墙体…', 'Reading the room names…': '正在读取房间名称…', 'Working out the size…': '正在推算尺寸…', 'This is not a floor plan': '这不是平面图', 'So Maquette designed a house in the shape of your picture. For a house with its own rooms, open its floor plan.': '所以 Maquette 按图片的形状设计了一栋房子。想要真实的房间，请打开它的平面图。', 'The size comes from the drawing’s scale.': '尺寸按图纸的比例计算。', 'The size comes from the numbers on the drawing.': '尺寸按图上标注的数字计算。', 'The size comes from the areas written on the drawing.': '尺寸按图上写的面积计算。', 'The size is an estimate, judged by the doors. You can enter the true width under Correct plan.': '尺寸是按门的宽度估算的，可以在“修正平面图”里输入真实宽度。', 'No sizes could be read, so the size is a guess. You can enter the true width under Correct plan.': '图上读不到尺寸，大小是猜的，可以在“修正平面图”里输入真实宽度。', 'One room read from your drawing, {m} m²': '从图纸读出 1 个房间，约 {m} 平方米', '{n} rooms read from your drawing, {m} m²': '从图纸读出 {n} 个房间，约 {m} 平方米', 'Some walls were hard to make out. Compare them with your drawing.': '有些墙看不太清楚，请和原图核对一下。', 'Check the plan': '核对平面图', 'This is a section, not a floor plan. Add the floor plan and Maquette will build the house.': '这是剖面图，不是平面图。请添加平面图，Maquette 就能建房。', 'This is an elevation, not a floor plan. Add the floor plan and Maquette will build the house.': '这是立面图，不是平面图。请添加平面图，Maquette 就能建房。', 'Looks right': '没问题', 'Finding rooms and furniture…': '正在辨认房间和家具…', 'Drawing a floor plan from its shapes…': '正在根据图形设计平面图…',
    'One moment, this part is still arriving…': '稍等，这部分还在加载…', 'Raising the walls…': '正在砌墙…', 'Furnishing the rooms…': '正在布置房间…', 'Planting the garden…': '正在种植花园…', 'Changing the style…': '正在更换风格…', 'Filming the tour…': '正在拍摄导览…', 'Filming the tour, {n}%': '正在拍摄导览，{n}%',
    'The plan was read, but no house could be built from it. Try a clearer copy of the drawing. ({why})': '图纸读出来了，但没能建成房子。请换一份更清晰的图纸再试。（{why}）',
    'This plan could not be built. Undo the last change and try again.': '这个平面没能建成房子。请撤销上一步再试一次。',
    'Walls rise while you draw on paper': '边在纸上画，墙边升起来', 'The camera is ready. Open the menu and press Live camera.': '摄像头已就绪。打开菜单，点“实时取景”。',
    'This browser cannot save films. Chrome, Edge and Safari can.': '这个浏览器无法保存影片，请使用 Chrome、Edge 或 Safari。', 'This device cannot show the furnished house, so here is the model studio.': '这台设备无法显示精装房子，所以打开了模型工作室。', 'There is not enough in this picture to build a house from.': '这张图片内容太少，做不成房子。',
    'Rounded arches, bouclé and pale oak in warm cream': '圆拱、羊羔绒与浅橡木，一室温润奶油色', 'Rammed earth, limewash, travertine and worn timber': '夯土墙、石灰涂料、洞石与岁月老木', 'Walnut, olive and rust, globe lamps under long low eaves': '胡桃木、橄榄绿与铁锈红，长檐之下球灯点点', 'Limestone, panelled walls, herringbone oak and brass': '石灰石外墙、石膏线护墙板、人字拼橡木与黄铜', 'White planes, steel tube, black leather and primary colours': '白色体块、镀铬钢管、黑色皮革与三原色', 'Pink, ochre and cobalt plaster, lava stone and still water': '粉、赭、钴蓝的灰泥墙，火山石与一池静水',
    'Smooth white render, pale oak, thin floating edges': '细腻白墙、浅色橡木、轻薄挑檐', 'White walls, grey tile, walnut lattice and a moon gate': '白墙、灰瓦、胡桃木花格与月洞门', 'Cedar boards, deep thin eaves, moss and maple': '雪松木板、深远薄檐、青苔与枫树', 'Board-marked concrete, dark steel, walnut and leather': '木纹清水混凝土、深色钢材、胡桃木与皮革', 'Long hand-made brick, perforated screens, bronze frames': '手工长砖、镂空砖墙、青铜窗框', 'Dark stone, champagne metal and lines of light': '深色石材、香槟色金属与线形灯光',
    'Inside {title}. W, A, S and D walk, the arrow keys look around.': '在“{title}”里。按 W、A、S、D 行走，用方向键环顾四周。', '{title}, a house in 3D. Arrow keys turn it, plus and minus zoom.': '{title}，3D 房子。方向键旋转，加号和减号缩放。',

    // the page
    'Setting out the model.': '正在准备模型…', 'Undo': '撤销', 'Redo': '重做', 'Present': '展示', 'Back to studio': '返回编辑', 'Done': '完成', 'Build it as': '搭建方式', 'Studio': '工作室', 'Drop your design here': '把设计拖到这里',

    // the model on its stage
    'Flat': '平铺', 'Built': '立起', 'Apart': '拆开', 'Flat, built or apart': '平铺、立起或拆开', 'Turn': '旋转', 'Pick up': '拿起', 'What dragging does': '拖动时的作用', 'Scatter': '打散', 'Put back': '复原', 'Step inside': '走进去', 'Step out': '走出来',
    'Drag to look around. Press the floor to walk there.': '拖动可环顾四周，点地面就走过去。', 'Drag to turn the house. Press a window to step inside.': '拖动可以转动房子，点一下窗户就能走进去。',
    'Drag to look around. Tap the floor or use the stick to walk.': '拖动可以环顾四周；点地面，或用左下角的摇杆走动。', 'Look by moving the phone': '转动手机来环顾四周', 'Move to look': '转动看', 'Your phone did not allow this. You can still drag to look around.': '手机没有允许这项功能，仍然可以拖动来环顾四周。', 'This phone does not share its movement here. You can still drag to look around.': '这台手机在这里没有提供转动数据，仍然可以拖动来环顾四周。',
    'Run your pointer over the pins. Drag to turn.': '在针面上划过试试，拖动可旋转。',
    'Drag a piece off. Let go near its place and it snaps back.': '把部件拖下来，在原位附近松手会自动归位。',
    'Drag to turn. Press a piece to lift it.': '拖动可旋转，点一下部件会把它抬起。',
    '{n} m², measured from the drawing': '{n} 平方米，按图纸测算',
    'Name': '名称', 'Living room': '客厅', 'Name this piece': '给这个部件起个名字', 'Note others see': '大家会看到的说明', 'What should people know about it?': '想让大家了解什么？', 'Room': '房间', 'Piece': '部件',
    '{title}, a 3D piece. Arrow keys turn it, plus and minus zoom.': '{title}，3D 模型。方向键旋转，加号和减号缩放。',
    'Ask about it': '咨询', 'About {title}': '关于“{title}”', 'I\'d like to talk about "{title}" in {finish}.': '你好，我对“{title}”（{finish}）感兴趣，想和你聊聊。',
    'This piece needs WebGL, which is switched off in this browser. Try another browser or device.': '这个模型需要 WebGL，但当前浏览器没有开启。请换一个浏览器或设备。',
    'Maquette needs WebGL, which is switched off in this browser. Turn on hardware acceleration, or try another browser.': 'Maquette 需要 WebGL，但当前浏览器没有开启。请打开硬件加速，或换一个浏览器。',
    'Sun position. Arrow keys move it.': '太阳的位置，用方向键移动。', '{n} degrees high': '高度 {n} 度',

    // finishes, builds and tabs
    'Card': '卡纸', 'White model': '白模', 'Timber': '木材', 'Acrylic': '亚克力', 'Glaze': '釉面', 'Metal': '金属', 'Concrete': '混凝土',
    'Stacked sheets': '层叠板片', 'Raised plan': '立体平面图', 'Field of pins': '针雕', 'Soft shapes': '圆润造型',
    'Design': '设计', 'Build': '搭建', 'Finish': '材质', 'Light': '光线', 'Share': '分享',

    // Design
    'Draw something': '画点什么', 'The model rises as you draw.': '一边画，模型一边立起来。', 'Keep drawing': '继续画', 'Your sheet is as you left it.': '画纸还是你上次离开时的样子。', 'New drawing': '新画一张', 'Photo of a drawing': '拍下手绘', 'Live camera': '实时取景', 'Open a file': '打开文件',
    'Title': '标题', 'Untitled': '未命名', 'My drawing': '我的画', 'Pasted design': '粘贴的设计', 'Made on this device': '在这台设备上做的', 'Delete': '删除', 'Delete {title}': '删除“{title}”', 'Deleted. ': '已删除。', 'Bring it back': '恢复', 'Samples to play with': '试玩样例',
    'Casa poster': '小屋海报', 'Casa': '小屋', 'House plan': '住宅平面图', 'Courtyard house': '庭院住宅', 'Fjord': '峡湾', 'Fjord at dusk': '暮色峡湾', 'Nine shapes': '九个形状', 'Shaded pear': '光影梨子', 'Pear': '梨子',
    'Reading the design…': '正在读取设计…', 'Cutting pieces…': '正在裁切部件…',
    'Read as a drawing in ink, so it became a raised plan. Set its real width under Build.': '识别为线稿，已做成立体平面图。可在“搭建”里设置实际宽度。',
    'Read as a photo or shaded picture, so it became a field of pins.': '识别为照片或有明暗的图片，已做成针雕。',
    'Read as flat artwork in {n} colours, so it became stacked sheets.': '识别为 {n} 种颜色的平面图案，已做成层叠板片。',
    'That file type cannot be read. Use PNG, JPG, SVG or PDF.': '无法读取这种文件。请使用 PNG、JPG、SVG 或 PDF。',
    'That picture is empty. Check that its layers are visible, then export it again.': '这张图片是空白的。请确认图层可见，再重新导出。',
    'This browser is not allowed to read that file where it is. Files inside WeChat are often like this. Save a copy to your desktop or downloads, then open the copy.': '浏览器没有权限读取这个位置的文件，微信里的文件常会这样。请先另存到桌面或“下载”文件夹，再打开那一份。',
    'That PDF has a password. Save a copy without one, then open the copy.': '这个 PDF 有密码。请先另存一份不带密码的，再打开那一份。', 'That file is damaged or did not finish downloading. Get it again, then open the new copy.': '这个文件已损坏，或者没有下载完。请重新获取，再打开新的那一份。',
    'The PDF reader did not load. Check the connection and try again.': 'PDF 阅读组件没有加载成功。请检查网络后重试。', 'That page could not be drawn. Choose another page, or export it as PNG.': '这一页画不出来。请换一页，或导出为 PNG。', 'That picture could not be read. Export it again as PNG or JPG.': '这张图片读不出来。请重新导出为 PNG 或 JPG。',
    'That file opened, but no model could be made from it. Try a simpler page or picture. ({why})': '文件已打开，但没能做成模型。请换一张更简单的页面或图片。（{why}）', 'Maquette cannot read CAD files. Export the drawing as a PDF and add that.': 'Maquette 读不了 CAD 文件。请把图纸导出为 PDF，再添加进来。',
    'Fill walls drawn as two lines': '填实双线墙', 'Which page?': '选哪一页？', 'Page {n}': '第 {n} 页', 'Choose another page': '换一页', 'Show the whole sheet': '显示整张图纸', 'Trim to the plan': '只留平面图', 'The drawing says 1:{by}, so this is {n} m wide. You can change that under Build.': '图上标着 1:{by}，所以宽度是 {n} 米。可在“搭建”里修改。',
    'That picture could not be opened. Try taking it again.': '这张照片打不开，请重新拍一张。',

    // Build
    'Build as': '搭建方式', 'Sheet thickness': '板片厚度', '{n} cm on a 30 cm piece': '{n} 厘米（模型长 30 厘米）', 'Colours': '颜色数量', 'up to {n}': '最多 {n} 种', 'Small details': '细节', 'Smooth edges': '边缘平滑', 'Puff': '饱满度',
    'Real width of the drawing': '图纸的实际宽度', '{n} m': '{n} 米', 'Wall height': '墙高', 'Thinnest wall to raise': '能立起的最薄墙体', 'How dark walls are': '墙线的深浅', 'Dark wall tops': '墙顶涂成深色',
    'Pins along the long side': '长边的针数', 'Height': '高度', 'What rises': '升起的部分', 'Light areas rise': '亮的地方升起', 'Dark areas rise': '暗的地方升起', 'Follow the layer order': '按图层顺序升起',
    'Parts': '组成部分', 'Layers, top to bottom': '图层（从上到下）', 'Layer {n}': '图层 {n}', 'Thickness': '厚度', 'Floor': '地面', 'Rooms': '房间', 'Walls': '墙体', 'Glass': '玻璃',
    'Colour of {name}': '{name}的颜色', 'Finish of {name}': '{name}的材质', 'Same finish as the piece': '与整体材质相同', 'Move up': '上移', 'Move down': '下移', 'Move {name} up': '上移{name}', 'Move {name} down': '下移{name}', 'Show': '显示', 'Hide': '隐藏', 'Show {name}': '显示{name}', 'Hide {name}': '隐藏{name}',

    // Finish and Light
    'Made from': '用什么做', 'Give single layers their own finish under Build, such as one brass sheet in a card model.': '在“搭建”里可以给单个图层换材质，比如在卡纸模型里放一层金属。', 'Keep shading and texture from the artwork': '保留原图的明暗和纹理', 'Backdrop': '背景', 'Backdrop {hex}': '背景 {hex}', 'Any colour': '任意颜色', 'Any backdrop colour': '任意背景颜色',
    'Sun': '太阳', 'Morning': '早晨', 'Midday': '正午', 'Afternoon': '下午', 'Evening': '傍晚', 'Drag the sun around the piece. Closer to the middle is higher in the sky.': '拖动太阳，让它绕着模型走。越靠近中心，太阳越高。', 'Shadow softness': '阴影柔和度', 'Lens blur': '镜头虚化',

    // Share
    'Save picture': '保存图片', 'Save as a web page': '保存为网页', 'Save 3D files': '保存 3D 文件', 'Developing the picture…': '正在冲印图片…', 'Developing the picture, {n}%': '正在冲印图片，{n}%', 'Packing the page…': '正在打包网页…', 'Packing 3D files…': '正在打包 3D 文件…',
    'Caption': '说明文字', 'One or two lines people see under the title.': '显示在标题下方的一两句话。', 'To label a piece, press it on the model and write its note there.': '想给部件加说明，就在模型上点它，再写下来。',
    'What people can do on the web page': '大家在网页上可以做什么', 'Lay it flat and pull the layers apart': '平铺模型、拆开图层', 'Pick pieces up and put them back': '拿起部件再放回去', 'Move the sun': '移动太阳', 'Step inside a plan': '走进平面图', 'Finishes they can try': '大家可以试的材质', 'Your email, if you want an "Ask about it" button': '你的邮箱（填写后，网页上会有“咨询”按钮）',
    '{title}, a 3D piece you can turn and take apart.': '{title}，可以旋转和拆开的 3D 模型。',
    'Saved.': '已保存。', 'Saved. Send the file, or put it on your site.': '已保存。可以直接发送这个文件，或放到你的网站上。', 'Saved. The GLB opens in Blender, Rhino and SketchUp. The USDZ opens in AR on an iPhone.': '已保存。GLB 可用 Blender、Rhino 和 SketchUp 打开，USDZ 可在 iPhone 上用 AR 查看。',
    'Not saved.': '没有保存。', 'A save is already open. Finish that one first.': '已经有一个保存窗口打开了，请先处理它。', 'This view could not save the file.': '这个页面无法保存文件。', 'This link can only save pictures. Ask the person who shared it with you for this file.': '通过这个链接只能保存图片。需要这个文件的话，请找分享链接给你的人。', 'That did not work. Reload the page and try again.': '没有成功。请刷新页面再试一次。',
    'Your picture': '你的图片', 'Send it': '发送', 'Close': '关闭', 'Press and hold the picture to save or send it.': '长按图片即可保存或发送。', 'Right-click the picture to save it.': '在图片上点右键即可保存。',

    // the drawing sheet
    'Drawing sheet': '画纸', 'Colour': '颜色', 'Ink': '墨色', 'Pink': '粉色', 'Orange': '橙色', 'Yellow': '黄色', 'Green': '绿色', 'Blue': '蓝色', 'Sky': '天蓝', 'Lilac': '淡紫',
    'Pen': '画笔', 'Fill': '填色', 'Erase': '橡皮', 'Size': '粗细', 'Colour in': '自动上色', 'New': '新建', 'Line width: thin': '线条粗细：细', 'Line width: medium': '线条粗细：中', 'Line width: thick': '线条粗细：粗',
    'Draw here. The model rises as you go.': '在这里画，模型会跟着立起来。', 'Fresh sheet. ': '已换上新画纸。', 'Go back to the last one': '回到上一张', 'Press it again for other colours.': '再点一次，换一组颜色。', 'Draw a closed shape first, such as a circle.': '先画一个封闭的形状，比如圆圈。',

    // paper and camera
    'Check the corners sit on the edges of the paper, then use it.': '确认四个圆点对准纸的四角，然后点“使用这幅画”。', 'Drag the four corners to the edges of the paper.': '把四个圆点拖到纸的四角。',
    'Reading the drawing…': '正在读取画作…', 'No lines were found. Move the slider toward faint lines, or take the photo in better light.': '没有找到线条。请把滑块往“浅线也要”移，或在亮一点的地方重拍。', 'Now draw on it, or press Colour in.': '现在可以接着画，或点“自动上色”。',
    'Bold lines only': '只要深线', 'Faint lines too': '浅线也要', 'Cancel': '取消', 'Stop camera': '关闭摄像头', 'Use this drawing': '使用这幅画', 'Press “Use this drawing” first.': '请先点“使用这幅画”。',
    'No camera was found on this device.': '这台设备上没有找到摄像头。', 'The camera is switched off for this page. Allow it in your browser settings, or take a photo instead.': '这个页面不能使用摄像头。请在浏览器设置里允许，或改用拍照。',
    'Waiting for the camera…': '正在等待摄像头…', 'Getting the camera ready…': '正在准备摄像头…', 'The camera is ready. Press Live camera.': '摄像头已就绪，请点“实时取景”。', 'Switch camera': '切换摄像头', 'That camera could not be opened.': '这个摄像头打不开。',
    'The camera is switched off here. Turn it on under Permissions in this page’s menu, or take a photo instead.': '这里的摄像头已关闭。请在本页菜单的“权限”（Permissions）里打开，或改用拍照。', 'Claude allows the camera, but this computer or browser is blocking it. Check its camera settings, or take a photo instead.': 'Claude 已允许使用摄像头，但这台电脑或浏览器拦住了它。请检查摄像头设置，或改用拍照。',
    'Hold your drawing up to the camera so the whole sheet shows.': '把画举到摄像头前，让整张纸都在画面里。', 'Point at the drawing so the whole sheet shows.': '对准画纸，让整张纸都在画面里。', 'Looking for the paper. A darker table helps.': '正在找画纸。放在深色桌面上更容易找到。', 'Watching. Take your hand away to see it rise.': '正在看你画。把手移开，模型就会立起来。', 'The sheet is blank. Start drawing.': '纸上还是空白的，开始画吧。', 'Hold steady until the model appears.': '请拿稳，等模型出现。',
    'Top left corner of the paper. Arrow keys move it.': '纸的左上角，用方向键移动。', 'Top right corner of the paper. Arrow keys move it.': '纸的右上角，用方向键移动。', 'Bottom right corner of the paper. Arrow keys move it.': '纸的右下角，用方向键移动。', 'Bottom left corner of the paper. Arrow keys move it.': '纸的左下角，用方向键移动。',
  };

  // The person's own choice comes first, then the language their device is set to.
  const KEY = 'maquette.lang', heard = [], fits = l => /^(zh|yue)\b/i.test(l) ? 'zh' : /^en\b/i.test(l) ? 'en' : null;
  let lang = (() => { try { const s = localStorage.getItem(KEY); if (s === 'en' || s === 'zh') return s; } catch {} for (const l of navigator.languages?.length ? navigator.languages : [navigator.language || 'en']) if (fits(l)) return fits(l); return 'en'; })();
  const t = (k, v) => { const s = lang === 'zh' && Object.hasOwn(ZH, k) ? ZH[k] : k; return v ? s.replace(/\{(\w+)\}/g, (_, n) => v[n]) : s; };

  // Text written straight into the page: data-w names what to translate, such as "text" or "aria-label title".
  const kept = new WeakMap(), page = () => { document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en'; document.querySelectorAll('[data-w]').forEach(e => { let k = kept.get(e); if (!k) kept.set(e, k = Object.fromEntries(e.dataset.w.split(' ').map(a => [a, a === 'text' ? e.textContent : e.getAttribute(a)]))); for (const a in k) a === 'text' ? e.textContent = t(k[a]) : e.setAttribute(a, t(k[a])); }); };
  page();
  // The typeface arrives on its own time, so a slow or blocked font service never holds up the app.

  return { t, page, zh: ZH, both: k => [k, ZH[k] || k], on: f => { heard.push(f); }, get lang() { return lang; }, get code() { return document.documentElement.lang; }, set(l) { if (l === lang) return; lang = l; try { localStorage.setItem(KEY, l); } catch {} page(); heard.forEach(f => f()); } };
})();
