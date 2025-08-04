// assets/js/image-to-3d.js
// منطق خاص بصفحة تحويل الصور إلى نماذج ثلاثية الأبعاد
document.addEventListener('DOMContentLoaded', function() {
  // الحصول على العناصر الأساسية من الصفحة
  const uploadArea = document.getElementById('uploadArea');
  const fileInput = document.getElementById('fileInput');
  const selectFilesBtn = document.getElementById('selectFilesBtn');
  const gallerySection = document.getElementById('gallerySection');
  const imageGallery = document.getElementById('imageGallery');
  const convertBtn = document.getElementById('convertBtn');
  const resultsSection = document.getElementById('resultsSection');
  const resultsContainer = document.getElementById('resultsContainer');
  
  // متغير لتخزين الصور المرفوعة
  let uploadedImages = [];
  
  // مفتاح API لـ Replicate
  const REPLICATE_API_TOKEN = 'r8_a4fkrTHS3gDeEW1j5Ea6gSc6o4I3Ssx33Rdc2'; // ضع هنا مفتاح API الخاص بك
  
  // تهيئة أحداث رفع الملفات
  function initializeUploadEvents() {
    // النقر على منطقة الرفع
    uploadArea.addEventListener('click', () => {
      fileInput.click();
    });
    
    // النقر على زر اختيار الملفات
    selectFilesBtn.addEventListener('click', () => {
      fileInput.click();
    });
    
    // اختيار الملفات
    fileInput.addEventListener('change', handleFileSelect);
    
    // أحداث السحب والإفلات
    uploadArea.addEventListener('dragover', handleDragOver);
    uploadArea.addEventListener('dragleave', handleDragLeave);
    uploadArea.addEventListener('drop', handleDrop);
  }
  
  // معالجة اختيار الملفات
  function handleFileSelect(e) {
    const files = Array.from(e.target.files);
    processFiles(files);
  }
  
  // معالجة السحب فوق المنطقة
  function handleDragOver(e) {
    e.preventDefault();
    uploadArea.classList.add('dragover');
  }
  
  // معالجة مغادرة السحب
  function handleDragLeave(e) {
    e.preventDefault();
    uploadArea.classList.remove('dragover');
  }
  
  // معالجة إفلات الملفات
  function handleDrop(e) {
    e.preventDefault();
    uploadArea.classList.remove('dragover');
    
    const files = Array.from(e.dataTransfer.files);
    processFiles(files);
  }
  
  // معالجة الملفات المختارة
  function processFiles(files) {
    // التحقق من نوع الملفات
    const validFiles = files.filter(file => {
      return file.type.startsWith('image/');
    });
    
    if (validFiles.length === 0) {
      showMessage('الرجاء اختيار صور صالحة', 'error');
      return;
    }
    
    // التحقق من حجم الملفات
    const maxSize = 10 * 1024 * 1024; // 10 ميجابايت
    const validSizeFiles = validFiles.filter(file => {
      return file.size <= maxSize;
    });
    
    if (validSizeFiles.length < validFiles.length) {
      showMessage('بعض الملفات كبيرة جداً. الحد الأقصى هو 10 ميجابايت للصورة الواحدة', 'error');
    }
    
    // معالجة الملفات الصالحة
    validSizeFiles.forEach(file => {
      addImageToGallery(file);
    });
    
    // إظهار قسم المعرض
    if (uploadedImages.length > 0) {
      gallerySection.style.display = 'block';
    }
  }
  
  // إضافة صورة إلى المعرض
  function addImageToGallery(file) {
    const reader = new FileReader();
    
    reader.onload = function(e) {
      const imageData = {
        file: file,
        url: e.target.result,
        id: Date.now() + Math.random()
      };
      
      uploadedImages.push(imageData);
      
      const imageItem = document.createElement('div');
      imageItem.className = 'image-item';
      imageItem.dataset.id = imageData.id;
      
      imageItem.innerHTML = `
        <img src="${imageData.url}" alt="${file.name}">
        <button class="remove-btn" onclick="removeImage('${imageData.id}')">
          <i class="fas fa-times"></i>
        </button>
      `;
      
      imageGallery.appendChild(imageItem);
    };
    
    reader.readAsDataURL(file);
  }
  
  // إزالة صورة من المعرض
  window.removeImage = function(imageId) {
    uploadedImages = uploadedImages.filter(img => img.id !== imageId);
    
    const imageItem = document.querySelector(`[data-id="${imageId}"]`);
    if (imageItem) {
      imageItem.remove();
    }
    
    // إخفاء المعرض إذا لم تعد هناك صور
    if (uploadedImages.length === 0) {
      gallerySection.style.display = 'none';
    }
  };
  
  // تهيئة زر التحويل
  function initializeConvertButton() {
    convertBtn.addEventListener('click', startConversion);
  }
  
  // بدء عملية التحويل
  function startConversion() {
    if (uploadedImages.length === 0) {
      showMessage('الرجاء رفع صور أولاً', 'error');
      return;
    }
    
    // التحقق من النقاط
    checkCoinsAndConvert();
  }
  
  // التحقق من النقاط والتحويل
  async function checkCoinsAndConvert() {
    const user = firebase.auth.currentUser;
    let hasEnoughCoins = false;
    
    if (user) {
      // المستخدم مسجل
      try {
        const coins = await userPointsFunctions.getUserCoins(user.uid);
        if (coins >= 1) {
          hasEnoughCoins = true;
          // خصم نقطة
          await userPointsFunctions.deductUserCoins(user.uid, 1);
          // تحديث عرض النقاط
          const updatedCoins = await userPointsFunctions.getUserCoins(user.uid);
          document.getElementById('coinsCount').textContent = updatedCoins;
        } else {
          showMessage('نقاطك المجانية غير كافية. يمكنك طلب المزيد من النقاط عبر التواصل معنا على واتساب', 'error');
          return;
        }
      } catch (error) {
        console.error("Error checking coins:", error);
        showMessage('حدث خطأ في التحقق من النقاط', 'error');
        return;
      }
    } else {
      // زائر
      const visitorCoins = userPointsFunctions.getVisitorCoins();
      if (visitorCoins >= 1) {
        hasEnoughCoins = true;
        // خصم نقطة
        userPointsFunctions.updateVisitorCoins(visitorCoins - 1);
        document.getElementById('visitorCoinsCount').textContent = visitorCoins - 1;
      } else {
        showMessage('نقاطك المجانية غير كافية. سجل دخولك للحصول على 8 نقاط مجانية كل شهر', 'error');
        return;
      }
    }
    
    if (!hasEnoughCoins) return;
    
    // بدء التحويل
    performConversion();
  }
  
  // تنفيذ عملية التحويل
  async function performConversion() {
    // تعطيل زر التحويل
    convertBtn.disabled = true;
    convertBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> <span>جاري التحويل...</span>';
    
    // إظهار شريط التقدم
    showProgress();
    
    try {
      // الحصول على خيارات التحويل
      const outputFormat = document.getElementById('outputFormat').value;
      const qualityLevel = document.getElementById('qualityLevel').value;
      const textureSize = document.getElementById('textureSize').value;
      
      // تحويل كل صورة
      const results = [];
      for (let i = 0; i < uploadedImages.length; i++) {
        const image = uploadedImages[i];
        updateProgress((i / uploadedImages.length) * 100);
        
        const result = await convertImageTo3D(image, outputFormat, qualityLevel, textureSize);
        results.push(result);
      }
      
      updateProgress(100);
      
      // إظهار النتائج
      showResults(results);
      
      showMessage('تم التحويل بنجاح', 'success');
    } catch (error) {
      console.error("Conversion error:", error);
      showMessage('حدث خطأ أثناء التحويل: ' + error.message, 'error');
      
      // استعادة النقطة في حالة الخطأ
      restoreCoins();
    } finally {
      // إعادة تفعيل زر التحويل
      convertBtn.disabled = false;
      convertBtn.innerHTML = '<i class="fas fa-cube"></i> <span>بدء التحويل</span>';
    }
  }
  
  // تحويل صورة إلى نموذج ثلاثي الأبعاد باستخدام Replicate API
  async function convertImageTo3D(imageData, format, quality, textureSize) {
    try {
      // تحويل الصورة إلى base64
      const base64Image = await fileToBase64(imageData.file);
      
      // إرسال الطلب إلى Replicate API
      const response = await fetch('https://api.replicate.com/v1/predictions', {
        method: 'POST',
        headers: {
          'Authorization': `Token ${REPLICATE_API_TOKEN}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          version: "e0d3fe8abce3ba86497ea3530d9eae59af7b2231b6c82bedfc32b0732d35ec3a",
          input: {
            image: base64Image, // تغيير من image_path إلى image
            do_remove_background: false,
            foreground_ratio: 0.85
          }
        })
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'فشل الاتصال بـ Replicate API');
      }
      
      const prediction = await response.json();
      
      // انتظار اكتمال التحويل
      let result = await pollPrediction(prediction.id);
      
      return {
        id: imageData.id,
        fileName: imageData.file.name,
        modelUrl: result.output,
        format: 'glb',
        quality: quality,
        textureSize: textureSize,
        thumbnailUrl: imageData.url
      };
    } catch (error) {
      console.error("Error converting image:", error);
      throw error;
    }
  }
  
  // تحويل الملف إلى base64
  function fileToBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result);
      reader.onerror = error => reject(error);
    });
  }
  
  // التحقق من حالة التحويل
  async function pollPrediction(predictionId) {
    const response = await fetch(`https://api.replicate.com/v1/predictions/${predictionId}`, {
      method: 'GET',
      headers: {
        'Authorization': `Token ${REPLICATE_API_TOKEN}`
      }
    });
    
    const prediction = await response.json();
    
    if (prediction.status === 'succeeded') {
      return prediction;
    } else if (prediction.status === 'failed') {
      throw new Error('فشل التحويل');
    } else {
      // الانتظار والتحقق مرة أخرى
      await new Promise(resolve => setTimeout(resolve, 1000));
      return pollPrediction(predictionId);
    }
  }
  
  // إظهار شريط التقدم
  function showProgress() {
    const progressContainer = document.createElement('div');
    progressContainer.className = 'progress-container';
    progressContainer.innerHTML = `
      <div class="progress-bar" id="progressBar"></div>
      <div class="progress-text" id="progressText">0%</div>
    `;
    
    convertBtn.parentNode.insertBefore(progressContainer, convertBtn.nextSibling);
  }
  
  // تحديث شريط التقدم
  function updateProgress(percent) {
    const progressBar = document.getElementById('progressBar');
    const progressText = document.getElementById('progressText');
    
    if (progressBar) {
      progressBar.style.width = percent + '%';
    }
    
    if (progressText) {
      progressText.textContent = Math.round(percent) + '%';
    }
  }
  
  // إظهار النتائج
  function showResults(results) {
    // إزالة شريط التقدم
    const progressContainer = document.querySelector('.progress-container');
    if (progressContainer) {
      progressContainer.remove();
    }
    
    // إظهار قسم النتائج
    resultsSection.style.display = 'block';
    
    // مسح النتائج القديمة
    resultsContainer.innerHTML = '';
    
    // إنشاء نتيجة لكل نموذج
    results.forEach((result, index) => {
      const resultItem = createResultItem(result, index);
      resultsContainer.appendChild(resultItem);
    });
    
    // التمرير إلى النتائج
    resultsSection.scrollIntoView({ behavior: 'smooth' });
  }
  
  // إنشاء عنصر نتيجة
  function createResultItem(result, index) {
    const resultItem = document.createElement('div');
    resultItem.className = 'result-item';
    
    resultItem.innerHTML = `
      <div class="model-preview">
        <img src="${result.thumbnailUrl}" alt="معاينة النموذج">
      </div>
      <div class="model-info">
        <h4>النموذج ${index + 1}</h4>
        <p>الصورة: ${result.fileName}</p>
        <p>الصيغة: ${result.format.toUpperCase()}</p>
        <p>الجودة: ${result.quality === 'low' ? 'منخفضة' : result.quality === 'medium' ? 'متوسطة' : 'عالية'}</p>
        <p>حجم النسيج: ${result.textureSize}px</p>
      </div>
      <button class="download-btn" onclick="downloadModel('${result.modelUrl}', '${result.fileName}', '${result.format}')">
        <i class="fas fa-download"></i>
        <span>تحميل النموذج</span>
      </button>
    `;
    
    return resultItem;
  }
  
  // تحميل النموذج
  window.downloadModel = function(modelUrl, fileName, format) {
    // إنشاء رابط تحميل
    const link = document.createElement('a');
    link.href = modelUrl;
    link.download = `${fileName.split('.')[0]}_3d.${format}`;
    link.target = '_blank';
    
    // محاكاة التحميل
    showMessage('جاري تحميل النموذج...', 'info');
    
    // فتح الرابط في نافذة جديدة
    link.click();
    
    setTimeout(() => {
      showMessage('تم تحميل النموذج بنجاح', 'success');
    }, 1500);
  };
  
  // استعادة النقطة في حالة الخطأ
  async function restoreCoins() {
    const user = firebase.auth.currentUser;
    
    if (user) {
      try {
        await userPointsFunctions.renewUserCoins(user.uid);
        const updatedCoins = await userPointsFunctions.getUserCoins(user.uid);
        document.getElementById('coinsCount').textContent = updatedCoins;
      } catch (error) {
        console.error("Error restoring coins:", error);
      }
    } else {
      const currentCoins = userPointsFunctions.getVisitorCoins();
      userPointsFunctions.updateVisitorCoins(currentCoins + 1);
      document.getElementById('visitorCoinsCount').textContent = currentCoins + 1;
    }
  }
  
  // إظهار رسالة للمستخدم
  function showMessage(text, type = 'info') {
    const message = document.createElement('div');
    message.className = `message ${type}`;
    message.textContent = text;
    
    // إضافة الرسالة بعد زر التحويل
    convertBtn.parentNode.insertBefore(message, convertBtn.nextSibling);
    
    // إخفاء الرسالة بعد 3 ثواني
    setTimeout(() => {
      if (message.parentNode) {
        message.parentNode.removeChild(message);
      }
    }, 3000);
  }
  
  // تهيئة الصفحة
  function initializePage() {
    initializeUploadEvents();
    initializeConvertButton();
  }
  
  // بدء التهيئة عند تحميل الصفحة
  initializePage();
});