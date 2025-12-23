import React from 'react';

import styles from './index.module.scss';

const Component = () => {
  return (
    <div className={styles.amirhoseinPourmand}>
      <p className={styles.description3}>
        <span className={styles.description}>
          In this project, I tried to restructure the&nbsp;
        </span>
        <span className={styles.description2}>Material 3 Design Kit</span>
        <span className={styles.description}>
          &nbsp;with a better method, and of course I also made a Persian version of
          it so that you can use it more easily in your work. I hope this project
          will be useful and practical for the design community, and I would be
          happy if you have any comments or suggestions to share with me :)
        </span>
      </p>
      <div className={styles.row}>
        <div className={styles.socialCard}>
          <p className={styles.redlInkAmirhpourmand3}>
            <span className={styles.redlInkAmirhpourmand}>
              redl.ink/
              <br />
            </span>
            <span className={styles.redlInkAmirhpourmand2}>amirhpourmand</span>
          </p>
        </div>
      </div>
      <img
        src="../image/mi60ecm5-00y61r1.svg"
        className={styles.backgroundGradient}
      />
    </div>
  );
}

export default Component;
